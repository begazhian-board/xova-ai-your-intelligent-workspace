import type { SVGProps } from "react";

export type XovaGlyphName =
  | "chat"
  | "new"
  | "image"
  | "code"
  | "settings"
  | "project"
  | "folder"
  | "folder-plus"
  | "search"
  | "menu"
  | "panel"
  | "profile"
  | "logout"
  | "arrow"
  | "idea"
  | "brain"
  | "web"
  | "workspace"
  | "file-search"
  | "attach"
  | "mic"
  | "voice"
  | "stop"
  | "send"
  | "instant"
  | "reasoning"
  | "vision"
  | "engineering"
  | "check"
  | "download"
  | "refresh"
  | "preview"
  | "back"
  | "trash"
  | "file"
  | "table"
  | "chart"
  | "laptop"
  | "mobile"
  | "tablet"
  | "monitor"
  | "award"
  | "copy"
  | "share"
  | "upvote"
  | "downvote"
  | "volume"
  | "mute"
  | "edit"
  | "flag"
  | "more"
  | "external"
  | "mail"
  | "upload";

export function XovaGlyph({
  name,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { name: XovaGlyphName }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ?? "h-5 w-5"}
      aria-hidden="true"
      {...common}
      {...props}
    >
      {name === "chat" && (
        <>
          <path d="M4 5.5h16v11H9l-5 3z" />
          <path d="M8 9h8M8 12.5h5" />
          <circle cx="17" cy="12.5" r=".7" fill="currentColor" />
        </>
      )}
      {name === "new" && (
        <>
          <path d="M12 4v16M4 12h16" />
          <circle cx="12" cy="12" r="9" strokeDasharray="2.5 3" opacity=".35" />
        </>
      )}
      {name === "image" && (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
          <circle cx="9" cy="9.5" r="1.7" />
          <path d="m5 17 4.5-4 3 2.5 2.5-2 4 3.5" />
          <path d="M17 4.5v3M15.5 6h3" />
        </>
      )}
      {name === "code" && (
        <>
          <path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" />
          <circle cx="12" cy="12" r="10" strokeDasharray="1 4" opacity=".25" />
        </>
      )}
      {name === "settings" && (
        <>
          <path d="m12 3 2 2.1 2.9-.1.8 2.8 2.3 1.6-.9 2.7.9 2.7-2.3 1.6-.8 2.8-2.9-.1-2 2.1-2-2.1-2.9.1-.8-2.8L4 14.8l.9-2.7L4 9.4l2.3-1.6.8-2.8 2.9.1z" />
          <circle cx="12" cy="12.1" r="3.1" />
          <path d="M12 1.8v1.4M22.2 12h-1.4" opacity=".45" />
        </>
      )}
      {name === "project" && (
        <>
          <path d="M3.5 8.5h6l2 2h9v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
          <path d="M3.5 8.5v-2a2 2 0 0 1 2-2h4l2 2h5" />
          <path d="M12 12.5v5M9.5 15h5" />
        </>
      )}
      {name === "folder" && (
        <>
          <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
          <path d="M3.5 10h17" />
        </>
      )}
      {name === "folder-plus" && (
        <>
          <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
          <path d="M15.5 12v5M13 14.5h5" />
        </>
      )}
      {name === "search" && (
        <>
          <circle cx="10.7" cy="10.7" r="6.7" />
          <path d="m16 16 4.5 4.5M8 10.7h5.4M10.7 8v5.4" opacity=".65" />
        </>
      )}
      {name === "menu" && (
        <>
          <path d="M4 6.5h16M4 12h10M4 17.5h16" />
          <circle cx="18" cy="12" r="1.3" />
        </>
      )}
      {name === "panel" && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M9 4v16M5.5 8h1M5.5 11h1" />
        </>
      )}
      {name === "profile" && (
        <>
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5 20c.7-3.4 3.1-5.2 7-5.2s6.3 1.8 7 5.2" />
          <path d="M3.5 7.5 5 6M20.5 7.5 19 6" opacity=".45" />
        </>
      )}
      {name === "logout" && (
        <>
          <path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10" />
          <path d="M14 8l4 4-4 4M18 12H9" />
          <path d="M14 4h4a2 2 0 0 1 2 2v2" opacity=".4" />
        </>
      )}
      {name === "arrow" && (
        <>
          <path d="M7 17 17 7M8 7h9v9" />
          <circle cx="12" cy="12" r="9" strokeDasharray="1 4" opacity=".3" />
        </>
      )}
      {name === "idea" && (
        <>
          <path d="M9 18h6M10 21h4M8.2 14.8a6 6 0 1 1 7.6 0c-.8.6-1.1 1.3-1.2 2.2h-5.2c-.1-.9-.4-1.6-1.2-2.2Z" />
          <path d="M12 2v2M4.8 5l1.4 1.4M19.2 5l-1.4 1.4" />
        </>
      )}
      {name === "brain" && (
        <>
          <path d="M12 5.2a3.2 3.2 0 0 0-5.9 1.7 3.5 3.5 0 0 0-1.2 6.4A3.4 3.4 0 0 0 8 19.5h4z" />
          <path d="M12 5.2a3.2 3.2 0 0 1 5.9 1.7 3.5 3.5 0 0 1 1.2 6.4 3.4 3.4 0 0 1-3.1 6.2H12z" />
          <path d="M8 9.5h2M14 9.5h2M9 14h2M14 14h2M12 5v14" />
        </>
      )}
      {name === "web" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.5 12h17M12 3c2.4 2.5 3.5 5.5 3.5 9S14.4 18.5 12 21c-2.4-2.5-3.5-5.5-3.5-9S9.6 5.5 12 3Z" />
          <path d="M5.5 6.5h13M5.5 17.5h13" opacity=".5" />
        </>
      )}
      {name === "workspace" && (
        <>
          <rect x="3.5" y="4" width="7" height="7" rx="2" />
          <rect x="13.5" y="4" width="7" height="7" rx="2" />
          <rect x="3.5" y="13" width="7" height="7" rx="2" />
          <path d="M17 13v7M13.5 16.5h7" />
        </>
      )}
      {name === "file-search" && (
        <>
          <path d="M6 3.5h8l4 4V15" />
          <path d="M14 3.5v4h4M6 3.5v17h6" />
          <circle cx="16.5" cy="16.5" r="3.5" />
          <path d="m19.2 19.2 2 2" />
        </>
      )}
      {name === "attach" && (
        <>
          <path d="m9 12.5 6.5-6.5a3 3 0 0 1 4.2 4.2l-8.5 8.5a5 5 0 0 1-7.1-7.1l8.4-8.4" />
          <path d="m8 14 7.5-7.5" opacity=".45" />
        </>
      )}
      {name === "mic" && (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6" />
          <path d="M5 8v3M19 8v3" opacity=".4" />
        </>
      )}
      {name === "voice" && (
        <>
          <path d="M3 10v4M7 6v12M11 3v18M15 7v10M19 9v6M22 11v2" />
          <circle cx="11" cy="12" r="2" fill="currentColor" opacity=".18" />
        </>
      )}
      {name === "stop" && (
        <>
          <rect x="5" y="5" width="14" height="14" rx="3" />
          <path d="M8 8h8v8H8z" fill="currentColor" opacity=".12" />
        </>
      )}
      {name === "send" && (
        <>
          <path d="m3 11 18-8-8 18-2.2-7.8z" />
          <path d="M10.8 13.2 21 3" />
          <path d="m3 11 7.8 2.2" opacity=".5" />
        </>
      )}
      {name === "instant" && (
        <>
          <path d="m13 2-8 12h6l-1 8 9-13h-6z" />
          <path d="M3 5h2M19 19h2" opacity=".45" />
        </>
      )}
      {name === "reasoning" && (
        <>
          <path d="M12 3 14 9l6 3-6 3-2 6-2-6-6-3 6-3z" />
          <circle cx="12" cy="12" r="2" />
        </>
      )}
      {name === "vision" && (
        <>
          <path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="3" />
          <path d="m18.5 4 .8-1.5M5.5 4 4.7 2.5" opacity=".45" />
        </>
      )}
      {name === "engineering" && (
        <>
          <path d="M5 5h14v14H5z" />
          <path d="M8 9h8M8 12h5M8 15h8M12 5v14" opacity=".7" />
          <circle cx="18.5" cy="5.5" r="2" fill="currentColor" opacity=".18" />
        </>
      )}
      {name === "check" && (
        <>
          <path d="m5 12.5 4.5 4.5L19.5 7" />
          <circle cx="12" cy="12" r="9" strokeDasharray="2 3" opacity=".3" />
        </>
      )}
      {name === "download" && (
        <>
          <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 18v2h16v-2" />
        </>
      )}
      {name === "refresh" && (
        <>
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2" />
        </>
      )}
      {name === "preview" && (
        <>
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 21h8M12 17v4M7 10s1.8-3 5-3 5 3 5 3-1.8 3-5 3-5-3-5-3Z" />
          <circle cx="12" cy="10" r="1" />
        </>
      )}
      {name === "back" && (
        <>
          <path d="M19 12H5M11 6l-6 6 6 6" />
          <path d="M20 5v14" opacity=".25" />
        </>
      )}
      {name === "trash" && (
        <>
          <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" />
          <path d="M10 10v7M14 10v7" />
        </>
      )}
      {name === "file" && (
        <>
          <path d="M6 3.5h8l4 4V20H6z" />
          <path d="M14 3.5v4h4M9 12h6M9 15.5h6" />
        </>
      )}
      {name === "table" && (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="M3.5 10h17M9 4.5v15M15 4.5v15" />
        </>
      )}
      {name === "chart" && (
        <>
          <path d="M4 19.5h16M5.5 17V11M11 17V5M16.5 17V8" />
          <path d="m4.5 8 5-3 5 2 5-4" />
          <circle cx="4.5" cy="8" r="1" fill="currentColor" />
          <circle cx="9.5" cy="5" r="1" fill="currentColor" />
          <circle cx="14.5" cy="7" r="1" fill="currentColor" />
          <circle cx="19.5" cy="3" r="1" fill="currentColor" />
        </>
      )}
      {name === "laptop" && (
        <>
          <rect x="5" y="4" width="14" height="11" rx="1.8" />
          <path d="M3 19h18l-2-4H5z" />
          <path d="M10 17h4" opacity=".5" />
        </>
      )}
      {name === "mobile" && (
        <>
          <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
          <path d="M10 5h4M11 18.5h2" />
        </>
      )}
      {name === "tablet" && (
        <>
          <rect x="4.5" y="2.5" width="15" height="19" rx="2.5" />
          <path d="M10 5h4M11 18.5h2" />
        </>
      )}
      {name === "monitor" && (
        <>
          <rect x="3" y="3.5" width="18" height="13" rx="2" />
          <path d="M12 16.5v4M8 20.5h8M7 7.5h10" />
        </>
      )}
      {name === "award" && (
        <>
          <circle cx="12" cy="9" r="6" />
          <path d="m8.5 14-1 7 4.5-2.5 4.5 2.5-1-7" />
          <path d="m12 5.5 1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z" />
        </>
      )}
      {name === "copy" && (
        <>
          <rect x="8" y="7" width="11" height="13" rx="2" />
          <path d="M15 7V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2" />
        </>
      )}
      {name === "share" && (
        <>
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="m8.2 10.8 7.5-4.4M8.2 13.2l7.5 4.4" />
        </>
      )}
      {name === "upvote" && (
        <>
          <path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2l-1 4h6a2 2 0 0 1 2 2l-1.5 7H7" />
          <path d="M10 15h6" opacity=".4" />
        </>
      )}
      {name === "downvote" && (
        <>
          <path d="M7 13V4H4v9zM7 13l4 7a2 2 0 0 0 2-2l-1-4h6a2 2 0 0 0 2-2l-1.5-7H7" />
          <path d="M10 9h6" opacity=".4" />
        </>
      )}
      {name === "volume" && (
        <>
          <path d="M4 10v4h4l5 4V6l-5 4zM16 9a5 5 0 0 1 0 6M18.5 6.5a8.5 8.5 0 0 1 0 11" />
        </>
      )}
      {name === "mute" && (
        <>
          <path d="M4 10v4h4l5 4V6l-5 4zM17 9l4 6M21 9l-4 6" />
        </>
      )}
      {name === "edit" && (
        <>
          <path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5z" />
          <path d="m13.8 6.7 3.5 3.5M4 4h6" />
        </>
      )}
      {name === "flag" && (
        <>
          <path d="M5 21V4M5 5h13l-2 4 2 4H5" />
          <path d="M5 4V2" opacity=".4" />
        </>
      )}
      {name === "more" && (
        <>
          <circle cx="5" cy="12" r="1.4" fill="currentColor" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
          <circle cx="19" cy="12" r="1.4" fill="currentColor" />
        </>
      )}
      {name === "external" && (
        <>
          <path d="M13 4h7v7M20 4l-9 9" />
          <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
        </>
      )}
      {name === "mail" && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
          <path d="M7 16h3" opacity=".45" />
        </>
      )}
      {name === "upload" && (
        <>
          <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M4 17v3h16v-3" />
        </>
      )}
    </svg>
  );
}
