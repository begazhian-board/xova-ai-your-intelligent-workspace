import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowDown, Info, X } from "lucide-react";
import { toast } from "sonner";
import { Composer } from "@/components/xova/Composer";
import { DeveloperSignature } from "@/components/xova/DeveloperSignature";
import { Message } from "@/components/xova/Message";
import { Sidebar } from "@/components/xova/Sidebar";
import { SettingsDialog } from "@/components/xova/SettingsDialog";
import { Topbar } from "@/components/xova/Topbar";
import { Welcome, AgentLinks } from "@/components/xova/Welcome";
import { QuickTools } from "@/components/xova/QuickTools";
import { ReplyRobot, useMascotState } from "@/components/xova/Mascot";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useConversation } from "@/hooks/useConversation";
import { useProfile } from "@/hooks/useProfile";
import { useAppearance } from "@/lib/appearance";
import { useI18n } from "@/lib/i18n";
import { conversationTitle, type Attachment, type ModeId } from "@/lib/xova";
import { exportConversation } from "@/lib/conversation-export";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "XOVA AI | Intelligent AI Chat, Research & Creation" },
      {
        name: "keywords",
        content:
          "XOVA AI, Xova AI assistant, AI chat, AI workspace, Arabic AI assistant, web research, AI image generation",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      {
        name: "description",
        content:
          "XOVA AI is an intelligent AI workspace for conversations, web research, file and image understanding, and AI image generation in Arabic and English.",
      },
      { property: "og:title", content: "XOVA AI | Intelligent AI Chat, Research & Creation" },
      {
        property: "og:description",
        content:
          "Chat, research the web, understand files and images, and create with AI in one intelligent workspace.",
      },
    ],
  }),
  component: Workspace,
});

function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: "error" | "info";
  children: React.ReactNode;
  onDismiss: () => void;
}) {
  const { t } = useI18n();
  const Icon = tone === "error" ? AlertTriangle : Info;
  return (
    <div
      role="status"
      className={
        tone === "error"
          ? "mx-auto flex w-full max-w-3xl items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          : "mx-auto flex w-full max-w-3xl items-start gap-2 rounded-xl border border-border bg-subtle px-3 py-2 text-xs text-muted-foreground"
      }
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("nav.close")}
        className="xv-focus rounded p-0.5 hover:opacity-80"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

type WorkspacePreferences = {
  autoScroll: boolean;
  showQuickTools: boolean;
  showExportButtons: boolean;
};
const WORKSPACE_PREFERENCES_KEY = "xova-workspace-preferences-v1";
const DEFAULT_WORKSPACE_PREFERENCES: WorkspacePreferences = {
  autoScroll: true,
  showQuickTools: true,
  showExportButtons: true,
};
function readWorkspacePreferences(): WorkspacePreferences {
  try {
    const value = window.localStorage.getItem(WORKSPACE_PREFERENCES_KEY);
    if (value) return { ...DEFAULT_WORKSPACE_PREFERENCES, ...JSON.parse(value) };
  } catch {
    /* Keep safe defaults when storage is unavailable. */
  }
  return DEFAULT_WORKSPACE_PREFERENCES;
}

type DeviceLayout = "mobile" | "tablet" | "desktop";
type DeviceLayoutPreference = "auto" | DeviceLayout;
const DEVICE_LAYOUT_STORAGE_KEY = "xova-device-layout";

function getDeviceLayout(width: number, preference: DeviceLayoutPreference): DeviceLayout {
  if (preference !== "auto") return preference;
  if (width < 768) return "mobile";
  if (width < 1280) return "tablet";
  return "desktop";
}

function readDeviceLayoutPreference(): DeviceLayoutPreference {
  try {
    const saved = window.localStorage.getItem(DEVICE_LAYOUT_STORAGE_KEY);
    if (saved === "mobile" || saved === "tablet" || saved === "desktop") return saved;
  } catch {
    // Keep automatic layout when browser storage is unavailable.
  }
  return "auto";
}

function Workspace() {
  const { t, dir } = useI18n();
  const navigate = useNavigate();
  const { session, user, loading: authLoading, signOut } = useAuth();
  const { setAppearance } = useAppearance();
  const { profile, loading: profileLoading, update } = useProfile(user?.id);

  const [collapsed, setCollapsed] = useState(false);
  const [deviceLayout, setDeviceLayout] = useState<DeviceLayout>("desktop");
  const [deviceLayoutPreference, setDeviceLayoutPreference] =
    useState<DeviceLayoutPreference>("auto");
  const [drawer, setDrawer] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [spaceDialogKind, setSpaceDialogKind] = useState<"project" | "folder" | null>(null);
  const [spaceName, setSpaceName] = useState("");
  const [spaceRenameOpen, setSpaceRenameOpen] = useState(false);
  const [spaceRenameId, setSpaceRenameId] = useState<string | null>(null);
  const [spaceRenameValue, setSpaceRenameValue] = useState("");
  const [confirmDeleteSpace, setConfirmDeleteSpace] = useState<string | null>(null);
  const [mode, setMode] = useState<ModeId>("instant");
  const [imageMode, setImageMode] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [workspacePreferences, setWorkspacePreferences] = useState<WorkspacePreferences>(
    DEFAULT_WORKSPACE_PREFERENCES,
  );

  useEffect(() => {
    setWorkspacePreferences(readWorkspacePreferences());
  }, []);

  const updateWorkspacePreferences = (patch: Partial<WorkspacePreferences>) => {
    setWorkspacePreferences((current) => {
      const next = { ...current, ...patch };
      try {
        window.localStorage.setItem(WORKSPACE_PREFERENCES_KEY, JSON.stringify(next));
      } catch {
        /* Preference remains active for this session. */
      }
      return next;
    });
  };
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const previousLayoutRef = useRef<DeviceLayout | null>(null);
  const deviceLayoutPreferenceRef = useRef<DeviceLayoutPreference>("auto");

  useEffect(() => {
    deviceLayoutPreferenceRef.current = readDeviceLayoutPreference();
    setDeviceLayoutPreference(deviceLayoutPreferenceRef.current);

    const syncDeviceLayout = () => {
      const nextLayout = getDeviceLayout(window.innerWidth, deviceLayoutPreferenceRef.current);
      setDeviceLayout(nextLayout);
      if (previousLayoutRef.current !== nextLayout) {
        setCollapsed(nextLayout === "tablet");
        if (nextLayout !== "mobile") setDrawer(false);
        previousLayoutRef.current = nextLayout;
      }
    };

    syncDeviceLayout();
    window.addEventListener("resize", syncDeviceLayout);
    return () => window.removeEventListener("resize", syncDeviceLayout);
  }, []);

  const handleDeviceLayoutChange = (preference: DeviceLayoutPreference) => {
    deviceLayoutPreferenceRef.current = preference;
    setDeviceLayoutPreference(preference);
    try {
      window.localStorage.setItem(DEVICE_LAYOUT_STORAGE_KEY, preference);
    } catch {
      // The current selection still applies for this session.
    }
    const nextLayout = getDeviceLayout(window.innerWidth, preference);
    setDeviceLayout(nextLayout);
    setCollapsed(nextLayout === "tablet");
    previousLayoutRef.current = nextLayout;
    setDrawer(false);
  };

  useEffect(() => {
    if (!authLoading && !user) void navigate({ to: "/welcome", replace: true });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (profile) {
      setMode(profile.default_mode);
      setAppearance({ theme: profile.theme, lang: profile.language });
    }
  }, [profile, setAppearance]);

  const aiConfig = useMemo(
    () => ({
      personality: profile?.personality ?? "friendly",
      customPersonality: profile?.custom_personality ?? null,
      responseStyle: profile?.response_style ?? "balanced",
      language: profile?.language ?? "en",
      displayName: profile?.display_name ?? null,
    }),
    [profile],
  );

  const {
    messages,
    loading: messagesLoading,
    status,
    error,
    notice,
    setError,
    setNotice,
    send,
    stop,
    regenerate,
    generateImage,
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
  } = useConversation(user?.id, aiConfig);
  const mascotState = useMascotState(status);

  // Intelligent scrolling: follow the stream only while the user is at the bottom.
  // The workspace is mounted after auth/profile loading, so reattach once it becomes ready.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node || authLoading || !user || profileLoading || !profile) return;

    const onScroll = () => {
      const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
      const atBottom = distanceFromBottom < 96;
      pinnedRef.current = atBottom;
      setShowScrollToBottom(!atBottom && node.scrollHeight > node.clientHeight + 120);
    };

    onScroll();
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, [authLoading, user, profileLoading, profile]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || !workspacePreferences.autoScroll || !pinnedRef.current) return;
    node.scrollTop = messages.length ? node.scrollHeight : 0;
  }, [messages, status, workspacePreferences.autoScroll]);

  const userMessageCount = messages.filter((message) => message.role === "user").length;
  const assistantResponse = useMemo(() => {
    const latest = [...messages]
      .reverse()
      .find(
        (message) => message.role === "assistant" && !message.streaming && message.content.trim(),
      );
    return latest ? { id: latest.id, content: latest.content } : null;
  }, [messages]);
  const title =
    conversations.find((c) => c.id === activeId)?.title ??
    (userMessageCount >= 3 ? conversationTitle(messages) : null);

  const handleSend = useCallback(
    (text: string, attachments: Attachment[]) => {
      pinnedRef.current = true;
      void send({ text, attachments, mode });
    },
    [mode, send],
  );

  const handleGenerateImage = useCallback(
    async (prompt: string) => {
      pinnedRef.current = true;
      const result = await generateImage(prompt, "1:1");
      if (result) toast.success(t("toast.imageReady"));
    },
    [generateImage, t],
  );

  const handleNewChat = useCallback(() => {
    setDrawer(false);
    newChat();
  }, [newChat]);

  const jumpTo = useCallback((messageId: string) => {
    setDrawer(false);
    const node = document.getElementById(`msg-${messageId}`);
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
    void navigate({ to: "/auth", replace: true });
  }, [navigate, signOut]);

  if (authLoading || !user || profileLoading || !profile) {
    return (
      <main className="flex min-h-screen flex-col gap-4 bg-background p-6">
        <Skeleton className="h-9 w-48 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded" />
        <Skeleton className="mt-auto h-28 w-full max-w-3xl self-center rounded-2xl" />
      </main>
    );
  }

  const email = user.email ?? "";
  const displayName = profile.display_name ?? profile.username ?? email.split("@")[0] ?? "";

  const sidebar = (onCloseDrawer?: () => void) => (
    <Sidebar
      collapsed={collapsed && !onCloseDrawer}
      onToggleCollapsed={() => setCollapsed((value) => !value)}
      messages={messages}
      loading={messagesLoading}
      conversations={conversations}
      spaces={spaces}
      onCreateSpace={(kind) => {
        setSpaceDialogKind(kind);
        setSpaceName("");
      }}
      onRenameSpace={(id) => {
        const space = spaces.find((item) => item.id === id);
        if (!space) return;
        setSpaceRenameId(id);
        setSpaceRenameValue(space.name);
        setSpaceRenameOpen(true);
      }}
      onDeleteSpace={(id) => setConfirmDeleteSpace(id)}
      onMoveConversation={(id, spaceId) => {
        void moveConversation(id, spaceId).then(({ error: moveError }) =>
          moveError ? toast.error(t("err.generic")) : toast.success(t("toast.saved")),
        );
      }}
      activeId={activeId}
      onSelect={(id) => {
        setDrawer(false);
        select(id);
      }}
      onRename={(id) => {
        setRenameId(id);
        setRenameValue(conversations.find((c) => c.id === id)?.title ?? "");
        setRenameOpen(true);
      }}
      onDelete={(id) => setConfirmDelete(id)}
      onNewChat={handleNewChat}
      onOpenSettings={() => {
        setDrawer(false);
        setSettingsOpen(true);
      }}
      onSignOut={() => void handleSignOut()}
      onJumpTo={jumpTo}
      displayName={displayName}
      email={email}
      avatarUrl={profile.avatar_url}
      {...(onCloseDrawer ? { onCloseDrawer } : {})}
    />
  );

  return (
    <div
      dir={dir}
      data-device-layout={deviceLayout}
      className="xv-shell relative isolate flex h-dvh overflow-hidden text-foreground"
    >
      <div
        className={`xv-left-rail relative z-10 ${deviceLayout === "mobile" ? "hidden" : "hidden md:flex"} ${collapsed ? "is-collapsed" : ""}`}
      >
        {sidebar()}
      </div>

      <Dialog open={drawer} onOpenChange={setDrawer}>
        <DialogContent
          dir={dir}
          className={`${dir === "rtl" ? "left-auto right-0" : "left-0"} top-0 h-dvh w-[86vw] max-w-xs translate-x-0 translate-y-0 gap-0 rounded-none border-0 p-0 ${deviceLayout === "mobile" ? "" : "md:hidden"}`}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{t("nav.conversation")}</DialogTitle>
          </DialogHeader>
          {sidebar(() => setDrawer(false))}
        </DialogContent>
      </Dialog>

      <main
        dir={dir}
        data-empty={!messagesLoading && messages.length === 0}
        className="xv-main-panel xv-ambient relative z-10 flex min-w-0 flex-1 flex-col"
      >
        <Topbar
          title={title}
          mode={mode}
          onModeChange={setMode}
          deviceLayout={deviceLayout}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenDrawer={() => setDrawer(true)}
          onNewChat={handleNewChat}
        />

        {workspacePreferences.showExportButtons && messages.length > 0 && !messagesLoading && (
          <div
            className="flex flex-wrap items-center justify-end gap-2 px-4 pb-2 sm:px-6"
            aria-label={dir === "rtl" ? "تصدير المحادثة" : "Export conversation"}
          >
            {(["txt", "md", "zip"] as const).map((format) => (
              <button
                key={format}
                type="button"
                onClick={() => {
                  try {
                    exportConversation(
                      messages.filter((message) => !message.streaming),
                      format,
                    );
                    toast.success(dir === "rtl" ? "تم تجهيز التصدير" : "Export prepared");
                  } catch (caught) {
                    console.error("Conversation export failed", caught);
                    toast.error(t("err.generic"));
                  }
                }}
                className="xv-focus rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-hover hover:text-foreground"
              >
                {format === "txt" ? "TXT" : format === "md" ? "Markdown" : "ZIP"}
              </button>
            ))}
          </div>
        )}

        <div className="chat-stream relative min-h-0 flex-1">
          <div ref={scrollRef} className="h-full min-h-0 overflow-y-auto">
            {messagesLoading ? (
              <div
                role="status"
                aria-label={dir === "rtl" ? "جارٍ تحميل المحادثة" : "Loading conversation"}
                className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8"
              >
                <Skeleton className="h-10 w-2/3 self-end rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex min-h-full flex-col">
                <Welcome displayName={profile.display_name} />
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
                {messages.map((message, index) => (
                  <div key={message.id} id={`msg-${message.id}`}>
                    <Message
                      message={message}
                      robotState={index === messages.length - 1 ? mascotState : "idle"}
                      onRegenerate={() => {
                        pinnedRef.current = true;
                        void regenerate(message.id, message.mode ?? mode);
                      }}
                      onEdit={(content) => setDraft(content)}
                    />
                  </div>
                ))}
                {status === "generating" && messages.at(-1)?.role === "user" && (
                  <div
                    role="status"
                    dir="ltr"
                    className="flex items-center gap-3 text-sm text-muted-foreground"
                  >
                    <ReplyRobot state={mascotState} ar={dir === "rtl"} />
                    <span dir={dir}>{t("state.generating")}</span>
                  </div>
                )}
              </div>
            )}
          </div>
          {messages.length > 0 && showScrollToBottom && (
            <button
              type="button"
              onClick={() => {
                const node = scrollRef.current;
                if (!node) return;
                pinnedRef.current = true;
                setShowScrollToBottom(false);
                node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
              }}
              aria-label={dir === "rtl" ? "الانتقال إلى أحدث رسالة" : "Scroll to latest message"}
              title={dir === "rtl" ? "أحدث رسالة" : "Latest message"}
              className="xv-focus absolute bottom-4 left-1/2 z-20 grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full border border-border bg-elevated/95 text-foreground shadow-lg backdrop-blur transition hover:bg-hover"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
        </div>

        {(error || notice) && (
          <div className="flex flex-col gap-2 px-3 pb-2 sm:px-6">
            {error && (
              <Banner tone="error" onDismiss={() => setError(null)}>
                {t(error)}
              </Banner>
            )}
            {notice && (
              <Banner tone="info" onDismiss={() => setNotice(null)}>
                {t(notice)}
              </Banner>
            )}
          </div>
        )}

        {!messagesLoading && messages.length === 0 && <AgentLinks />}
        <div className="xv-composer-dock mx-auto flex w-full max-w-6xl items-end gap-2 px-4 sm:gap-3 sm:px-6">
          <Composer
            mode={mode}
            onModeChange={setMode}
            status={status}
            enterToSend={profile.enter_to_send}
            imageMode={imageMode}
            onToggleImageMode={() => setImageMode((value) => !value)}
            onSend={handleSend}
            onGenerateImage={(prompt) => void handleGenerateImage(prompt)}
            onStop={stop}
            assistantResponse={assistantResponse}
            accessToken={session?.access_token ?? null}
            seedText={draft}
            onSeedConsumed={() => setDraft(null)}
          />
        </div>
        <footer className="xv-developer-footer">
          <DeveloperSignature variant="compact" />
        </footer>
      </main>

      {workspacePreferences.showQuickTools && messages.length > 0 && (
        <QuickTools onPick={(text) => setDraft(text)} />
      )}

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        profile={profile}
        email={email}
        workspacePreferences={workspacePreferences}
        onWorkspacePreferencesChange={updateWorkspacePreferences}
        deviceLayoutPreference={deviceLayoutPreference}
        onDeviceLayoutChange={handleDeviceLayoutChange}
        onUpdate={async (patch) => {
          const result = await update(patch);
          if (!result.error && (patch.theme || patch.language)) {
            setAppearance({
              ...(patch.theme ? { theme: patch.theme } : {}),
              ...(patch.language ? { lang: patch.language } : {}),
            });
          }
          return result;
        }}
        onDeleteConversation={() => {
          setSettingsOpen(false);
          if (activeId) setConfirmDelete(activeId);
        }}
      />

      <Dialog
        open={spaceDialogKind !== null}
        onOpenChange={(open) => !open && setSpaceDialogKind(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader className="text-start">
            <DialogTitle className="text-base">
              {spaceDialogKind === "project"
                ? dir === "rtl"
                  ? "إنشاء مشروع جديد"
                  : "Create a new project"
                : dir === "rtl"
                  ? "إنشاء مجلد جديد"
                  : "Create a new folder"}
            </DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {dir === "rtl" ? "الاسم" : "Name"}
            </span>
            <input
              autoFocus
              maxLength={80}
              value={spaceName}
              onChange={(event) => setSpaceName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (!spaceDialogKind || !spaceName.trim()) return;
                  void createSpace(spaceName, spaceDialogKind).then(({ error: createError }) => {
                    if (createError) toast.error(t("err.generic"));
                    else toast.success(t("toast.saved"));
                    setSpaceDialogKind(null);
                  });
                }
              }}
              placeholder={dir === "rtl" ? "اكتب الاسم هنا" : "Enter a name"}
              className="xv-focus w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSpaceDialogKind(null)}
              className="xv-focus rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
            >
              {t("dialog.cancel")}
            </button>
            <button
              type="button"
              disabled={!spaceName.trim()}
              onClick={() => {
                if (!spaceDialogKind || !spaceName.trim()) return;
                void createSpace(spaceName, spaceDialogKind).then(({ error: createError }) => {
                  if (createError) toast.error(t("err.generic"));
                  else toast.success(t("toast.saved"));
                  setSpaceDialogKind(null);
                });
              }}
              className="xv-focus rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground disabled:opacity-50"
            >
              {dir === "rtl" ? "إنشاء" : "Create"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={spaceRenameOpen} onOpenChange={setSpaceRenameOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="text-start">
            <DialogTitle className="text-base">
              {dir === "rtl" ? "إعادة تسمية المساحة" : "Rename space"}
            </DialogTitle>
          </DialogHeader>
          <input
            autoFocus
            maxLength={80}
            value={spaceRenameValue}
            onChange={(event) => setSpaceRenameValue(event.target.value)}
            className="xv-focus w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSpaceRenameOpen(false)}
              className="xv-focus rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
            >
              {t("dialog.cancel")}
            </button>
            <button
              type="button"
              disabled={!spaceRenameValue.trim()}
              onClick={() => {
                if (!spaceRenameId || !spaceRenameValue.trim()) return;
                void renameSpace(spaceRenameId, spaceRenameValue).then(({ error: e }) =>
                  e ? toast.error(t("err.generic")) : toast.success(t("toast.saved")),
                );
                setSpaceRenameOpen(false);
              }}
              className="xv-focus rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground disabled:opacity-50"
            >
              {t("dialog.save")}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmDeleteSpace !== null}
        onOpenChange={(open) => !open && setConfirmDeleteSpace(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>
              {dir === "rtl" ? "حذف المشروع أو المجلد؟" : "Delete this project or folder?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dir === "rtl"
                ? "المحادثات الموجودة بداخله مش هتتمسح، لكنها هترجع للمحادثات غير المصنفة."
                : "Chats inside it will not be deleted; they will become unfiled."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!confirmDeleteSpace) return;
                void removeSpace(confirmDeleteSpace).then(({ error: e }) =>
                  e ? toast.error(t("err.generic")) : toast.success(t("toast.deleted")),
                );
                setConfirmDeleteSpace(null);
              }}
            >
              {t("dialog.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="text-start">
            <DialogTitle className="text-base">{t("dialog.rename.title")}</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("dialog.rename.label")}
            </span>
            <input
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              className="xv-focus w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameOpen(false)}
              className="xv-focus rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
            >
              {t("dialog.cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                if (renameId)
                  void rename(renameId, renameValue.trim() || null).then(({ error: e }) =>
                    e ? toast.error(t("err.generic")) : toast.success(t("toast.saved")),
                  );
                setRenameOpen(false);
              }}
              className="xv-focus rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground"
            >
              {t("dialog.save")}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete !== null} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>{t("dialog.delete.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("dialog.delete.body")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmDelete) void remove(confirmDelete);
                toast.success(t("toast.deleted"));
              }}
            >
              {t("dialog.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
