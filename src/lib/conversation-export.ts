import type { ChatMessage } from "@/lib/xova";

function transcript(messages: ChatMessage[], markdown: boolean) {
  return messages
    .map((message) => {
      const role = message.role === "user" ? "You" : "XOVA";
      const time = new Date(message.createdAt).toLocaleString();
      const body = message.content || (message.imageUrl ? "[Generated image]" : "");
      const files = message.attachments
        .map((file) => `- ${file.name} (${file.mime}, ${file.size} bytes)`)
        .join("\n");
      return markdown
        ? `## ${role}\n\n*${time}*\n\n${body}${files ? `\n\nAttachments:\n${files}` : ""}`
        : `${role} — ${time}\n\n${body}${files ? `\n\nAttachments:\n${files}` : ""}`;
    })
    .join(markdown ? "\n\n---\n\n" : "\n\n====================\n\n");
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function decodeDataUrl(value: string) {
  const comma = value.indexOf(",");
  if (comma < 0) throw new Error("Invalid data URL");
  const header = value.slice(0, comma);
  const payload = value.slice(comma + 1);
  if (header.includes(";base64")) {
    const binary = atob(payload);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }
  return new TextEncoder().encode(decodeURIComponent(payload));
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(files: { name: string; data: Uint8Array }[]) {
  const encoder = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const write16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true);
  const write32 = (view: DataView, at: number, value: number) => view.setUint32(at, value, true);
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const header = new Uint8Array(30 + name.length);
    const view = new DataView(header.buffer);
    write32(view, 0, 0x04034b50);
    write16(view, 4, 20);
    write16(view, 6, 0x0800);
    write16(view, 8, 0);
    write32(view, 14, crc);
    write32(view, 18, file.data.length);
    write32(view, 22, file.data.length);
    write16(view, 26, name.length);
    header.set(name, 30);
    local.push(header, file.data);
    const entry = new Uint8Array(46 + name.length);
    const ev = new DataView(entry.buffer);
    write32(ev, 0, 0x02014b50);
    write16(ev, 4, 20);
    write16(ev, 6, 20);
    write16(ev, 8, 0x0800);
    write16(ev, 10, 0);
    write32(ev, 16, crc);
    write32(ev, 20, file.data.length);
    write32(ev, 24, file.data.length);
    write16(ev, 28, name.length);
    write32(ev, 42, offset);
    entry.set(name, 46);
    central.push(entry);
    offset += header.length + file.data.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  write32(endView, 0, 0x06054b50);
  write16(endView, 8, files.length);
  write16(endView, 10, files.length);
  write32(endView, 12, centralSize);
  write32(endView, 16, offset);
  return new Blob(
    [...local, ...central, end].map((part) => part.slice().buffer as ArrayBuffer),
    { type: "application/zip" },
  );
}

export function exportConversation(messages: ChatMessage[], format: "txt" | "md" | "zip") {
  if (!messages.length) return;
  const content = transcript(messages, format !== "txt");
  if (format !== "zip") {
    download(
      new Blob([content], {
        type: format === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8",
      }),
      `xova-conversation.${format}`,
    );
    return;
  }
  const encoder = new TextEncoder();
  const files = [{ name: "conversation.md", data: encoder.encode(content) }];
  const used = new Set<string>();
  for (const message of messages) {
    for (const attachment of message.attachments) {
      if (!attachment.dataUrl || used.has(attachment.name)) continue;
      used.add(attachment.name);
      try {
        files.push({
          name: `attachments/${attachment.name.replace(/[\\/\\\\]/g, "_")}`,
          data: decodeDataUrl(attachment.dataUrl),
        });
      } catch {
        /* Keep the transcript even if one attachment is malformed. */
      }
    }
  }
  download(zipStore(files), "xova-conversation.zip");
}
