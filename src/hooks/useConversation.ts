import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Attachment, ChatMessage, ModeId, SourceRef } from "@/lib/xova";
import { newId } from "@/lib/xova";
import { selectChatContext } from "@/lib/chat-contract";

const SOURCES_PREFIX = "\u241E SOURCES ";
const TRAILER_PREFIX = "\u241F";

interface SendOptions {
  text: string;
  attachments: Attachment[];
  mode: ModeId;
}

interface AiConfig {
  personality: string;
  customPersonality?: string | null;
  responseStyle: string;
  language: string;
  displayName?: string | null;
}

interface DbRow {
  id: string;
  role: string;
  content: string;
  attachments: unknown;
  sources: unknown;
  image_url: string | null;
  mode: string | null;
  created_at: string;
}

function rowToMessage(row: DbRow): ChatMessage {
  return {
    id: row.id,
    role: row.role === "assistant" ? "assistant" : "user",
    content: row.content,
    attachments: Array.isArray(row.attachments) ? (row.attachments as Attachment[]) : [],
    sources: Array.isArray(row.sources) ? (row.sources as SourceRef[]) : [],
    imageUrl: row.image_url,
    mode: (row.mode as ModeId | null) ?? null,
    createdAt: row.created_at,
  };
}

/** Attachments are stripped of heavy payloads before persisting. */
function persistableAttachments(attachments: Attachment[]) {
  return attachments.map((a) => ({
    id: a.id,
    name: a.name,
    mime: a.mime,
    size: a.size,
    kind: a.kind,
    dataUrl: a.kind === "image" ? a.dataUrl : undefined,
  }));
}

export interface ConversationSummary {
  id: string;
  title: string | null;
  updatedAt: string;
  spaceId: string | null;
}

export interface ConversationSpace {
  id: string;
  name: string;
  kind: "project" | "folder";
  updatedAt: string;
}

export function useConversation(userId: string | undefined, config: AiConfig) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [spaces, setSpaces] = useState<ConversationSpace[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;
  const skipLoadRef = useRef(false);
  const [loading, setLoading] = useState(Boolean(userId));
  const [status, setStatus] = useState<"idle" | "submitted" | "streaming" | "generating">("idle");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setActiveId(null);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([
      supabase
        .from("conversations")
        .select("id,title,updated_at,space_id")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("conversation_spaces")
        .select("id,name,kind,updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
    ]).then(([conversationResult, spaceResult]) => {
      if (!active) return;
      if (conversationResult.error)
        console.error("conversations load", conversationResult.error.message);
      if (spaceResult.error) console.error("conversation spaces load", spaceResult.error.message);
      const list = (conversationResult.data ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updated_at,
        spaceId: c.space_id,
      }));
      setSpaces(
        (spaceResult.data ?? []).map((space) => ({
          id: space.id,
          name: space.name,
          kind: space.kind as "project" | "folder",
          updatedAt: space.updated_at,
        })),
      );
      setConversations(list);
      // Always start on the welcome screen; keep prior conversations in the sidebar
      // without automatically opening the most recently updated one.
      activeIdRef.current = null;
      setActiveId(null);
      setMessages([]);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (skipLoadRef.current) {
      skipLoadRef.current = false;
      return;
    }
    if (!userId || !activeId) {
      setMessages([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", activeId)
      .order("created_at", { ascending: true })
      .then(({ data, error: dbError }) => {
        if (!active) return;
        if (dbError) console.error("messages load", dbError.message);
        setMessages(((data as DbRow[] | null) ?? []).map(rowToMessage));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, activeId]);

  /** Returns the active conversation id, creating a titled conversation on first use. */
  const ensureConversation = useCallback(
    async (firstText: string) => {
      if (activeIdRef.current) return activeIdRef.current;
      if (!userId) return null;
      const clean = firstText.replace(/\s+/g, " ").trim();
      const title: string | null = null;
      const { data, error: dbError } = await supabase
        .from("conversations")
        .insert({ user_id: userId, title })
        .select("id,title,updated_at")
        .single();
      if (dbError || !data) {
        console.error("conversation create", dbError?.message);
        return null;
      }
      skipLoadRef.current = true;
      activeIdRef.current = data.id;
      setActiveId(data.id);
      setConversations((list) => [
        { id: data.id, title: data.title, updatedAt: data.updated_at, spaceId: null },
        ...list,
      ]);

      // Generate a concise topic title in the background instead of copying the first message.
      void (async () => {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token;
          if (!token) return;
          const response = await fetch("/api/title", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ message: clean }),
          });
          if (!response.ok) return;
          const result = (await response.json()) as { title?: string | null };
          const generatedTitle = typeof result.title === "string" ? result.title.trim() : "";
          if (!generatedTitle) return;
          const { error: titleError } = await supabase
            .from("conversations")
            .update({ title: generatedTitle })
            .eq("id", data.id)
            .eq("user_id", userId);
          if (titleError) {
            console.error("conversation title save", titleError.message);
            return;
          }
          setConversations((list) =>
            list.map((conversation) =>
              conversation.id === data.id
                ? { ...conversation, title: generatedTitle }
                : conversation,
            ),
          );
        } catch (titleError) {
          console.error("conversation title generation", titleError);
        }
      })();

      return data.id;
    },
    [userId],
  );

  const touch = useCallback((id: string) => {
    const now = new Date().toISOString();
    setConversations((list) => {
      const item = list.find((c) => c.id === id);
      return item ? [{ ...item, updatedAt: now }, ...list.filter((c) => c.id !== id)] : list;
    });
    void supabase.from("conversations").update({ updated_at: now }).eq("id", id);
  }, []);

  const persist = useCallback(
    async (message: ChatMessage, targetConversationId?: string) => {
      const conversationId = targetConversationId ?? activeIdRef.current;
      if (!userId || !conversationId) return;
      touch(conversationId);
      const { error: dbError } = await supabase.from("messages").insert({
        id: message.id,
        conversation_id: conversationId,
        user_id: userId,
        role: message.role,
        content: message.content,
        attachments: JSON.parse(
          JSON.stringify(persistableAttachments(message.attachments)),
        ) as never,
        sources: JSON.parse(JSON.stringify(message.sources)) as never,
        image_url: message.imageUrl ?? null,
        mode: message.mode ?? null,
        created_at: message.createdAt,
      });
      if (dbError) console.error("message save", dbError.message);
    },
    [userId, touch],
  );

  const runCompletion = useCallback(
    async (history: ChatMessage[], mode: ModeId, conversationId: string) => {
      const controller = new AbortController();
      abortRef.current = controller;
      setError(null);
      setNotice(null);
      setStatus("submitted");

      const assistantId = newId();
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        attachments: [],
        sources: [],
        mode,
        createdAt: new Date().toISOString(),
        streaming: true,
      };
      setMessages((current) => [...current, assistantMessage]);
      let text = "";
      let sources: SourceRef[] = [];

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error("err.auth");

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            personality: configRef.current.personality,
            customPersonality: configRef.current.customPersonality,
            responseStyle: configRef.current.responseStyle,
            language: configRef.current.language,
            preferredName: configRef.current.displayName ?? null,
            messages: selectChatContext(history).map((message) => ({
              role: message.role,
              content: message.content,
              attachments: message.attachments,
            })),
          }),
        });

        if (!response.ok || !response.body) {
          let code = "err.unavailable";
          try {
            const json = (await response.json()) as { error?: string };
            if (json.error) code = json.error;
          } catch {
            /* non-JSON error */
          }
          throw new Error(code);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let streamNotice: string | null = null;
        let preludeDone = false;

        setStatus("streaming");

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          if (!preludeDone) {
            const newline = buffer.indexOf("\n");
            if (newline === -1) continue;
            const head = buffer.slice(0, newline);
            buffer = buffer.slice(newline + 1);
            preludeDone = true;
            if (head.startsWith(SOURCES_PREFIX)) {
              try {
                sources = JSON.parse(head.slice(SOURCES_PREFIX.length)) as SourceRef[];
              } catch {
                sources = [];
              }
            }
          }

          if (buffer) {
            text += buffer;
            buffer = "";
            const visible = text.split(TRAILER_PREFIX)[0]!;
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId ? { ...message, content: visible, sources } : message,
              ),
            );
          }
        }
        buffer += decoder.decode();
        if (preludeDone && buffer) {
          text += buffer;
          buffer = "";
        }

        if (!preludeDone) throw new Error("err.streamInterrupted");

        let streamError: string | null = null;
        const trailerAt = text.indexOf(TRAILER_PREFIX);
        if (trailerAt === -1) throw new Error("err.streamInterrupted");

        try {
          const trailer = JSON.parse(text.slice(trailerAt + TRAILER_PREFIX.length)) as {
            sources?: SourceRef[];
            error?: string | null;
            notice?: string | null;
          };
          if (Array.isArray(trailer.sources)) sources = trailer.sources;
          streamError = trailer.error ?? null;
          streamNotice = trailer.notice ?? null;
        } catch {
          throw new Error("err.streamInterrupted");
        }
        text = text.slice(0, trailerAt);

        const finalMessage: ChatMessage = {
          ...assistantMessage,
          content: text.trim(),
          sources,
          streaming: false,
          failed: Boolean(streamError),
        };
        if (streamNotice) setNotice(streamNotice);
        if (!finalMessage.content) throw new Error(streamError ?? "err.unavailable");
        setMessages((current) =>
          current.map((message) => (message.id === assistantId ? finalMessage : message)),
        );
        await persist(finalMessage, conversationId);
        if (streamError) setError(streamError);
      } catch (caught) {
        const aborted = caught instanceof DOMException && caught.name === "AbortError";
        const partial = text.split(TRAILER_PREFIX)[0]!.trim();
        if (partial) {
          const kept: ChatMessage = {
            ...assistantMessage,
            content: partial,
            sources,
            streaming: false,
            failed: !aborted,
          };
          setMessages((current) =>
            current.map((message) => (message.id === assistantId ? kept : message)),
          );
          await persist(kept, conversationId);
        } else {
          setMessages((current) => current.filter((message) => message.id !== assistantId));
        }
        if (!aborted) {
          const code = caught instanceof Error ? caught.message : "err.generic";
          setError(code.startsWith("err.") ? code : "err.network");
        }
      } finally {
        abortRef.current = null;
        setStatus("idle");
      }
    },
    [persist],
  );

  const send = useCallback(
    async ({ text, attachments, mode }: SendOptions) => {
      if (!userId) return;
      const userMessage: ChatMessage = {
        id: newId(),
        role: "user",
        content: text,
        attachments,
        sources: [],
        mode,
        createdAt: new Date().toISOString(),
      };
      const history = [...messages.filter((m) => !m.streaming), userMessage];
      setMessages(history);
      const conversationId = await ensureConversation(text);
      if (!conversationId) {
        setError("err.generic");
        return;
      }
      await Promise.all([
        persist(userMessage, conversationId),
        runCompletion(history, mode, conversationId),
      ]);
    },
    [messages, persist, runCompletion, userId, ensureConversation],
  );

  const regenerate = useCallback(
    async (assistantId: string, mode: ModeId) => {
      const index = messages.findIndex((m) => m.id === assistantId);
      if (index < 0) return;
      const history = messages.slice(0, index);
      setMessages(history);
      await supabase.from("messages").delete().eq("id", assistantId);
      const conversationId = activeIdRef.current;
      if (!conversationId) return;
      await runCompletion(history, mode, conversationId);
    },
    [messages, runCompletion],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    activeIdRef.current = null;
    setActiveId(null);
    setMessages([]);
    setError(null);
    setNotice(null);
  }, []);

  const select = useCallback((id: string) => {
    abortRef.current?.abort();
    setError(null);
    setNotice(null);
    activeIdRef.current = id;
    setActiveId(id);
  }, []);

  const createSpace = useCallback(
    async (name: string, kind: "project" | "folder") => {
      if (!userId) return { error: new Error("Not signed in"), data: null };
      const cleanName = name.trim().slice(0, 80);
      if (!cleanName) return { error: new Error("Name is required"), data: null };
      const { data, error: dbError } = await supabase
        .from("conversation_spaces")
        .insert({ user_id: userId, name: cleanName, kind })
        .select("id,name,kind,updated_at")
        .single();
      if (dbError || !data) return { error: dbError, data: null };
      const space = {
        id: data.id,
        name: data.name,
        kind: data.kind as "project" | "folder",
        updatedAt: data.updated_at,
      };
      setSpaces((list) => [space, ...list]);
      return { error: null, data: space };
    },
    [userId],
  );

  const renameSpace = useCallback(async (id: string, name: string) => {
    const cleanName = name.trim().slice(0, 80);
    if (!cleanName) return { error: new Error("Name is required") };
    const { error: dbError } = await supabase
      .from("conversation_spaces")
      .update({ name: cleanName })
      .eq("id", id);
    if (!dbError)
      setSpaces((list) =>
        list.map((space) => (space.id === id ? { ...space, name: cleanName } : space)),
      );
    return { error: dbError };
  }, []);

  const removeSpace = useCallback(async (id: string) => {
    const { error: dbError } = await supabase.from("conversation_spaces").delete().eq("id", id);
    if (!dbError) {
      setSpaces((list) => list.filter((space) => space.id !== id));
      setConversations((list) =>
        list.map((conversation) =>
          conversation.spaceId === id ? { ...conversation, spaceId: null } : conversation,
        ),
      );
    }
    return { error: dbError };
  }, []);

  const moveConversation = useCallback(
    async (id: string, spaceId: string | null) => {
      const { error: dbError } = await supabase
        .from("conversations")
        .update({ space_id: spaceId })
        .eq("id", id)
        .eq("user_id", userId ?? "");
      if (!dbError)
        setConversations((list) =>
          list.map((conversation) =>
            conversation.id === id ? { ...conversation, spaceId } : conversation,
          ),
        );
      return { error: dbError };
    },
    [userId],
  );

  const rename = useCallback(async (id: string, title: string | null) => {
    setConversations((list) => list.map((c) => (c.id === id ? { ...c, title } : c)));
    const { error: dbError } = await supabase.from("conversations").update({ title }).eq("id", id);
    return { error: dbError };
  }, []);

  const remove = useCallback(
    async (id: string) => {
      if (id === activeIdRef.current) newChat();
      setConversations((list) => list.filter((c) => c.id !== id));
      const { error: dbError } = await supabase.from("conversations").delete().eq("id", id);
      if (dbError) console.error("delete conversation", dbError.message);
    },
    [newChat],
  );

  const clear = useCallback(async () => {
    if (activeIdRef.current) await remove(activeIdRef.current);
  }, [remove]);

  const generateImage = useCallback(
    async (prompt: string, aspect: "1:1" | "3:2" | "2:3") => {
      if (!userId) return;
      setError(null);
      const userMessage: ChatMessage = {
        id: newId(),
        role: "user",
        content: prompt,
        attachments: [],
        sources: [],
        mode: "vision",
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current.filter((m) => !m.streaming), userMessage]);
      const conversationId = await ensureConversation(prompt);
      if (!conversationId) {
        setError("err.generic");
        return undefined;
      }
      await persist(userMessage, conversationId);
      setStatus("generating");

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error("err.auth");
        const response = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ prompt, aspect }),
        });
        const json = (await response.json()) as { image?: string; error?: string };
        if (!response.ok || !json.image) throw new Error(json.error ?? "err.imageFailed");

        const imageMessage: ChatMessage = {
          id: newId(),
          role: "assistant",
          content: "",
          attachments: [],
          sources: [],
          imageUrl: json.image,
          mode: "vision",
          createdAt: new Date().toISOString(),
        };
        setMessages((current) => [...current, imageMessage]);
        await persist(imageMessage, conversationId);
        return imageMessage;
      } catch (caught) {
        const code = caught instanceof Error ? caught.message : "err.imageFailed";
        setError(code.startsWith("err.") ? code : "err.imageFailed");
        return undefined;
      } finally {
        setStatus("idle");
      }
    },
    [persist, userId, ensureConversation],
  );

  return {
    conversations,
    spaces,
    createSpace,
    renameSpace,
    removeSpace,
    moveConversation,
    activeId,
    newChat,
    select,
    rename,
    remove,
    messages,
    loading,
    status,
    error,
    notice,
    setError,
    setNotice,
    send,
    stop,
    clear,
    regenerate,
    generateImage,
  };
}
