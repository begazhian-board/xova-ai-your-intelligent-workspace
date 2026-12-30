/* eslint-disable prettier/prettier */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, Bot, ChevronDown, Code2, Folder, Image as ImageIcon, LogOut, Palette, Pencil, PenLine, Search, Trash2, User, X } from "lucide-react";
import { XovaMark } from "./Logo";
import { XovaGlyph } from "./XovaGlyph";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/lib/xova";
import type { ConversationSpace, ConversationSummary } from "@/hooks/useConversation";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  messages: ChatMessage[];
  loading: boolean;
  conversations: ConversationSummary[];
  spaces: ConversationSpace[];
  onCreateSpace: (kind: "project" | "folder") => void;
  onRenameSpace: (id: string) => void;
  onDeleteSpace: (id: string) => void;
  onMoveConversation: (id: string, spaceId: string | null) => void;
  activeId: string | null;
  onSelect: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  onJumpTo: (messageId: string) => void;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  onCloseDrawer?: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapsed,
  messages,
  loading,
  conversations,
  spaces,
  onCreateSpace,
  onRenameSpace,
  onDeleteSpace,
  onMoveConversation,
  activeId,
  onSelect,
  onRename,
  onDelete,
  onNewChat,
  onOpenSettings,
  onSignOut,
  onJumpTo,
  displayName,
  email,
  avatarUrl,
  onCloseDrawer,
}: SidebarProps) {
  const { t, dir, lang } = useI18n();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return messages
      .filter((message) => message.content.toLowerCase().includes(needle))
      .slice(-25)
      .reverse();
  }, [messages, query]);

  if (collapsed) {
    return (
      <nav
        aria-label={t("nav.conversation")}
        dir={dir}
        className="xv-sidebar xv-sidebar-v3 xv-sidebar-collapsed hidden w-[68px] shrink-0 flex-col items-center gap-2 py-3 md:flex"
      >
        <span className="xv-sidebar-mini-brand" aria-label="XOVA">
          <XovaMark className="h-7 w-7" />
        </span>
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={t("nav.expand")}
          title={t("nav.expand")}
          className="xv-sidebar-mini-button xv-focus"
        >
          <XovaGlyph name="panel" className="h-[17px] w-[17px]" />
        </button>
        <span className="xv-sidebar-mini-separator" />
        <button
          type="button"
          onClick={onNewChat}
          aria-label={t("nav.newChat")}
          title={t("nav.newChat")}
          className="xv-sidebar-mini-button xv-sidebar-mini-primary xv-focus"
        >
          <XovaGlyph name="new" className="h-[18px] w-[18px]" />
        </button>
        <Link
          to="/images"
          aria-label={t("nav.imageStudio")}
          title={t("nav.imageStudio")}
          className="xv-sidebar-mini-button xv-focus"
        >
          <XovaGlyph name="image" className="h-[17px] w-[17px]" />
        </Link>
        <Link
          to="/coder"
          aria-label={t("nav.coder")}
          title={t("nav.coder")}
          className="xv-sidebar-mini-button xv-focus"
        >
          <XovaGlyph name="code" className="h-[17px] w-[17px]" />
        </Link>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t("nav.settings")}
          title={t("nav.settings")}
          className="xv-sidebar-mini-button xv-focus mt-auto"
        >
          <XovaGlyph name="settings" className="h-[17px] w-[17px]" />
        </button>
      </nav>
    );
  }

  return (
    <nav
      aria-label={t("nav.conversation")}
      dir={dir}
      className="xv-sidebar xv-sidebar-panel xv-sidebar-v3 flex h-full w-full shrink-0 flex-col md:w-[280px]"
    >
      <div className="xv-sidebar-v3-header">
        <div className="xv-sidebar-brand-lockup">
          <span className="xv-sidebar-brand-copy">
            <span className="xv-sidebar-brand-name">
              <span>X</span>OVA
            </span>
            <span className="xv-sidebar-brand-caption">AI WORKSPACE</span>
          </span>
        </div>
        {onCloseDrawer ? (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label={t("nav.close")}
            className="xv-sidebar-collapse-button xv-focus"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={t("nav.collapse")}
            title={t("nav.collapse")}
            className="xv-sidebar-collapse-button xv-focus hidden md:grid"
          >
            <XovaGlyph name="panel" className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="xv-sidebar-v3-primary">
        <button type="button" onClick={onNewChat} className="xv-sidebar-v3-new-chat xv-focus">
          <span className="xv-sidebar-v3-new-icon">
            <XovaGlyph name="new" className="h-[18px] w-[18px]" />
          </span>
          <span className="flex-1 text-start">{t("nav.newChat")}</span>
        </button>

        <div className="xv-sidebar-v3-section-label">{lang === "ar" ? "مساحتك" : "YOUR SPACE"}</div>
        <div className="flex gap-1 px-1 pb-2">
          <button
            type="button"
            onClick={() => onCreateSpace("project")}
            className="xv-sidebar-v3-nav-link xv-focus min-w-0 flex-1 text-xs"
          >
            <XovaGlyph name="project" className="h-4 w-4 shrink-0" />
            <span className="truncate">{lang === "ar" ? "مشروع" : "Project"}</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateSpace("folder")}
            className="xv-sidebar-v3-nav-link xv-focus min-w-0 flex-1 text-xs"
          >
            <XovaGlyph name="folder-plus" className="h-4 w-4 shrink-0" />
            <span className="truncate">{lang === "ar" ? "مجلد" : "Folder"}</span>
          </button>
        </div>
        {spaces.length > 0 && (
          <div className="flex max-h-56 flex-col gap-1 overflow-y-auto px-1 pb-2">
            {spaces.map((space) => (
              <div key={space.id} className="group/space min-w-0 rounded-lg">
                <div className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground hover:bg-hover">
                  {space.kind === "project" ? (
                    <XovaGlyph name="project" className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <XovaGlyph name="folder" className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {space.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRenameSpace(space.id)}
                    aria-label={lang === "ar" ? "إعادة تسمية" : "Rename"}
                    title={lang === "ar" ? "إعادة تسمية" : "Rename"}
                    className="xv-sidebar-v3-row-action xv-focus"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSpace(space.id)}
                    aria-label={lang === "ar" ? "حذف" : "Delete"}
                    title={lang === "ar" ? "حذف" : "Delete"}
                    className="xv-sidebar-v3-row-action xv-focus"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <ul className="ms-4 flex flex-col gap-0.5 border-s border-border ps-2">
                  {conversations
                    .filter((conversation) => conversation.spaceId === space.id)
                    .map((conversation) => (
                      <li key={conversation.id}>
                        <div
                          className={cn(
                            "xv-sidebar-v3-conversation group/item",
                            conversation.id === activeId && "is-active",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => onSelect(conversation.id)}
                            aria-current={conversation.id === activeId ? "page" : undefined}
                            className="xv-sidebar-v3-conversation-main xv-focus"
                          >
                            <span className="min-w-0 flex-1 truncate text-xs">
                              {conversation.title ?? t("nav.newChat")}
                            </span>
                          </button>
                          <span className="xv-sidebar-v3-row-actions">
                            <button
                              type="button"
                              onClick={() => onRename(conversation.id)}
                              aria-label={t("dialog.rename.title")}
                              className="xv-sidebar-v3-row-action xv-focus"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(conversation.id)}
                              aria-label={t("dialog.delete.title")}
                              className="xv-sidebar-v3-row-action xv-focus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        <div className="xv-sidebar-v3-nav">
          <Link
            to="/images"
            onClick={() => onCloseDrawer?.()}
            className="xv-sidebar-v3-nav-link xv-focus"
          >
            <XovaGlyph name="image" className="h-[17px] w-[17px]" />
            <span>{t("nav.imageStudio")}</span>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="xv-sidebar-v3-nav-link xv-focus w-full"
                aria-label={lang === "ar" ? "فتح الوكلاء" : "Open agents"}
              >
                <Bot className="h-[17px] w-[17px]" />
                <span className="flex-1 text-start">{lang === "ar" ? "الوكلاء" : "Agents"}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side="right"
              sideOffset={8}
              className="w-64 rounded-xl border border-border bg-popover p-1.5 shadow-xl"
            >
              <div className="px-2.5 pb-2 pt-1">
                <p className="text-xs font-semibold">{lang === "ar" ? "وكلاء XOVA" : "XOVA Agents"}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {lang === "ar" ? "اختار الوكيل المناسب لمهمتك" : "Choose the right agent for your task"}
                </p>
              </div>
              <DropdownMenuItem asChild>
                <Link to="/coder" onClick={() => onCloseDrawer?.()} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-500/10 text-blue-500"><Code2 className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">{lang === "ar" ? "XOVA Coder" : "XOVA Coder"}</span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">{lang === "ar" ? "برمجة وبناء المواقع" : "Code and build websites"}</span>
                  </span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
<Link to="/researcher" onClick={() => onCloseDrawer?.()} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5">
<span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-500/10 text-violet-500"><Search className="h-[18px] w-[18px]" /></span>
<span className="min-w-0 flex-1"><span className="block text-xs font-semibold">XOVA Researcher</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{lang === "ar" ? "بحث وجمع المعلومات" : "Research and information"}</span></span>
</Link></DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/writer" onClick={() => onCloseDrawer?.()} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-500"><PenLine className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold">XOVA Writer</span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">{lang === "ar" ? "كتابة وصناعة المحتوى" : "Writing and content"}</span>
                  </span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/designer" onClick={() => onCloseDrawer?.()} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-fuchsia-500/10 text-fuchsia-500"><Palette className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">XOVA Designer</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{lang === "ar" ? "التصميم والهوية البصرية" : "Visual design and branding"}</span></span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/analyst" onClick={() => onCloseDrawer?.()} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500/10 text-amber-500"><BarChart3 className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">XOVA Analyst</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{lang === "ar" ? "تحليل البيانات والملفات" : "Analyze data and files"}</span></span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem disabled className="flex items-center gap-3 rounded-lg px-2.5 py-2.5 opacity-70">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-pink-500/10 text-pink-500"><Palette className="h-[18px] w-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">XOVA Designer</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{lang === "ar" ? "تصميم الواجهات والأفكار" : "Design interfaces and visuals"}</span></span>
                <span className="text-[9px] text-muted-foreground">{lang === "ar" ? "قريبًا" : "Soon"}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="xv-sidebar-v3-search-wrap">
        <XovaGlyph
          name="search"
          className="xv-sidebar-search-icon pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("search.placeholder")}
          aria-label={t("nav.search")}
          className="xv-sidebar-v3-search xv-focus w-full"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("search.clear")}
            className="xv-sidebar-search-clear xv-focus"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="xv-sidebar-v3-list-head">
        <span>{query ? t("search.results") : lang === "ar" ? "محادثاتك" : "RECENTS"}</span>
        {!query && <span className="xv-sidebar-v3-count">{conversations.length}</span>}
      </div>

      <div className="xv-sidebar-list xv-sidebar-v3-list min-h-0 flex-1 overflow-y-auto">
        {query ? (
          results.length === 0 ? (
            <p className="xv-sidebar-v3-empty">{t("search.empty")}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {results.map((message) => (
                <li key={message.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpTo(message.id);
                      onCloseDrawer?.();
                    }}
                    className="xv-sidebar-v3-result xv-focus"
                  >
                    <span className="block text-xs font-semibold">
                      {message.role === "user" ? t("msg.you") : t("app.name")}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                      {message.content}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : loading ? (
          <div className="flex flex-col gap-2 px-1 pt-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-4/5 rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ) : conversations.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {conversations.filter(
              (conversation) =>
                !conversation.spaceId || !spaces.some((space) => space.id === conversation.spaceId),
            ).length > 0 && (
              <li className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {lang === "ar" ? "محادثات غير مصنفة" : "Unfiled chats"}
              </li>
            )}
            {conversations
              .filter(
                (conversation) =>
                  !conversation.spaceId ||
                  !spaces.some((space) => space.id === conversation.spaceId),
              )
              .map((conversation) => (
                <li key={conversation.id}>
                  <div
                    className={cn(
                      "xv-sidebar-v3-conversation group/item",
                      conversation.id === activeId && "is-active",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(conversation.id)}
                      aria-current={conversation.id === activeId ? "page" : undefined}
                      className="xv-sidebar-v3-conversation-main xv-focus"
                    >
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                        {conversation.title ?? t("nav.newChat")}
                      </span>
                    </button>
                    <span className="xv-sidebar-v3-row-actions">
                      <select
                        aria-label={
                          lang === "ar"
                            ? "نقل المحادثة إلى مشروع أو مجلد"
                            : "Move conversation to a project or folder"
                        }
                        value={conversation.spaceId ?? ""}
                        onChange={(event) =>
                          onMoveConversation(conversation.id, event.target.value || null)
                        }
                        className="xv-focus max-w-[92px] rounded-md border border-border bg-surface px-1 py-1 text-[10px] text-muted-foreground"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <option value="">{lang === "ar" ? "بدون" : "None"}</option>
                        {spaces.map((space) => (
                          <option key={space.id} value={space.id}>
                            {space.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onRename(conversation.id)}
                        aria-label={t("dialog.rename.title")}
                        title={t("dialog.rename.title")}
                        className="xv-sidebar-v3-row-action xv-focus"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(conversation.id)}
                        aria-label={t("dialog.delete.title")}
                        title={t("dialog.delete.title")}
                        className="xv-sidebar-v3-row-action xv-focus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </div>
                </li>
              ))}
          </ul>
        ) : (
          <div className="xv-sidebar-v3-empty-state">
            <span className="xv-sidebar-v3-empty-icon">
              <XovaGlyph name="chat" className="h-5 w-5" />
            </span>
            <p>{t("empty.noMessages")}</p>
            <span>
              {lang === "ar"
                ? "ابدأ محادثة جديدة وهتظهر هنا"
                : "Start a chat and it will show up here"}
            </span>
          </div>
        )}
      </div>

      <div className="xv-sidebar-v3-footer">
        <button type="button" onClick={onOpenSettings} className="xv-sidebar-v3-settings xv-focus">
          <XovaGlyph name="settings" className="h-[17px] w-[17px]" />
          <span>{t("nav.settings")}</span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className="xv-sidebar-v3-profile xv-focus">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="xv-sidebar-v3-avatar">
                <User className="h-4 w-4" />
              </span>
            )}
            <span className="min-w-0 flex-1 text-start">
              <span className="block truncate text-xs font-bold">{displayName}</span>
              <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                {email}
              </span>
            </span>
            <span className="xv-sidebar-profile-status" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuItem onClick={onOpenSettings}>
              <User className="me-2 h-4 w-4" />
              {t("nav.account")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onSignOut}>
              <LogOut className="me-2 h-4 w-4" />
              {t("nav.signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}

export const sidebarClasses = cn();
