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
  | "preview";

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
    </svg>
  );
}
