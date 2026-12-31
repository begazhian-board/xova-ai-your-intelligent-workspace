import { useEffect, useState } from "react";
import { XovaGlyph } from "./XovaGlyph";
import { DeveloperSignature } from "./DeveloperSignature";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Profile } from "@/hooks/useProfile";
import {
  MODES,
  PERSONALITIES,
  RESPONSE_STYLES,
  type LanguageId,
  type ModeId,
  type PersonalityId,
  type ResponseStyleId,
  type ThemeChoice,
} from "@/lib/xova";

export type DeviceLayoutPreference = "auto" | "mobile" | "tablet" | "desktop";

type SectionId =
  | "general"
  | "ai"
  | "chat"
  | "appearance"
  | "account"
  | "privacy"
  | "contact"
  | "about";

const SECTIONS: SectionId[] = [
  "general",
  "ai",
  "chat",
  "appearance",
  "account",
  "privacy",
  "contact",
  "about",
];

function SectionGlyph({ section }: { section: SectionId }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true" {...common}>
      {section === "general" && (
        <>
          <path d="M12 3.2 14 5l2.8-.2.8 2.7 2.4 1.5-.9 2.7.9 2.7-2.4 1.5-.8 2.7L14 18.4 12 20.2 10 18.4l-2.8.2-.8-2.7L4 14.4l.9-2.7L4 9l2.4-1.5.8-2.7L10 5z" />
          <circle cx="12" cy="11.7" r="3" />
        </>
      )}
      {section === "ai" && (
        <>
          <path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1" />
          <path d="M12 7.5 14.5 10 12 12.5 9.5 10zM12 12.5l2.5 2.5L12 17.5 9.5 15z" />
        </>
      )}
      {section === "chat" && (
        <>
          <path d="M4 5.5h16v11H9l-5 3z" />
          <path d="M8 9h8M8 12.5h5" />
        </>
      )}
      {section === "appearance" && (
        <>
          <path d="M12 3.5a8.5 8.5 0 1 0 0 17h1.2a2 2 0 0 0 1.4-3.4 1.7 1.7 0 0 1 1.2-2.9h1.1A3.6 3.6 0 0 0 20.5 10 8.5 8.5 0 0 0 12 3.5Z" />
          <circle cx="7.8" cy="10" r=".8" />
          <circle cx="11" cy="7.5" r=".8" />
          <circle cx="15" cy="8.5" r=".8" />
        </>
      )}
      {section === "account" && (
        <>
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5 20c.7-3.4 3.1-5.2 7-5.2s6.3 1.8 7 5.2" />
        </>
      )}
      {section === "privacy" && (
        <>
          <path d="M12 3 19 6v5.2c0 4.3-2.5 7.6-7 9.8-4.5-2.2-7-5.5-7-9.8V6z" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}
      {section === "contact" && (
        <>
          <path d="M4 5.5h16v11H9l-5 3z" />
          <path d="m7.5 9 4.5 3.5L16.5 9" />
        </>
      )}
      {section === "about" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5m0-8h.01" />
        </>
      )}
    </svg>
  );
}

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
  email: string;
  deviceLayoutPreference: DeviceLayoutPreference;
  onDeviceLayoutChange: (preference: DeviceLayoutPreference) => void;
  onUpdate: (patch: Partial<Profile>) => Promise<{ error?: string }>;
  onDeleteConversation: () => void;
  workspacePreferences: {
    autoScroll: boolean;
    showQuickTools: boolean;
    showExportButtons: boolean;
  };
  onWorkspacePreferencesChange: (
    patch: Partial<{ autoScroll: boolean; showQuickTools: boolean; showExportButtons: boolean }>,
  ) => void;
}

function Field({
  label,
  children,
  description,
}: {
  label: string;
  children: React.ReactNode;
  description?: string;
}) {
  return (
    <label className="xv-settings-field flex flex-col gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {description && <span className="text-xxs leading-relaxed text-faint">{description}</span>}
    </label>
  );
}

const inputClass =
  "xv-focus w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted-foreground";

function Choices<T extends string>({
  value,
  options,
  labelFor,
  onChange,
}: {
  value: T;
  options: readonly T[];
  labelFor: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "xv-focus rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
            value === option
              ? "border-brand bg-brand-soft text-brand"
              : "border-border text-muted-foreground hover:bg-hover hover:text-foreground",
          )}
        >
          {labelFor(option)}
        </button>
      ))}
    </div>
  );
}

export function SettingsDialog({
  open,
  onOpenChange,
  profile,
  email,
  deviceLayoutPreference,
  onDeviceLayoutChange,
  onUpdate,
  onDeleteConversation,
  workspacePreferences,
  onWorkspacePreferencesChange,
}: SettingsDialogProps) {
  const { t, lang, dir } = useI18n();
  const [section, setSection] = useState<SectionId>("general");
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [avatar, setAvatar] = useState(profile.avatar_url ?? "");
  const [custom, setCustom] = useState(profile.custom_personality ?? "");

  useEffect(() => {
    setDisplayName(profile.display_name ?? "");
    setUsername(profile.username ?? "");
    setAvatar(profile.avatar_url ?? "");
    setCustom(profile.custom_personality ?? "");
  }, [profile]);

  const save = async (patch: Partial<Profile>) => {
    const { error } = await onUpdate(patch);
    if (error) toast.error(t("err.generic"));
    else toast.success(t("settings.saved"));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        className="xv-settings-dialog max-h-[90vh] w-[calc(100vw-1rem)] max-w-4xl overflow-hidden rounded-3xl border border-border/70 p-0 shadow-float sm:w-auto"
      >
        <DialogHeader className="xv-settings-header border-b border-border/70 px-5 py-4 text-start sm:px-6">
          <DialogTitle className="flex items-center gap-3 text-base font-bold">
            <span className="xv-settings-title-icon grid h-10 w-10 place-items-center rounded-xl">
              <XovaGlyph name="settings" className="h-5 w-5" />
            </span>
            {t("settings.title")}
          </DialogTitle>
          <p className="mt-1 ps-[52px] text-xs leading-relaxed text-muted-foreground">
            {lang === "ar"
              ? "خصص تجربة XOVA بالطريقة اللي تناسبك."
              : "Personalize your XOVA workspace."}
          </p>
        </DialogHeader>

        <div className="xv-settings-layout flex max-h-[78vh] min-h-0 flex-col md:flex-row">
          <div
            role="navigation"
            aria-label={t("settings.title")}
            className="xv-settings-nav flex gap-1 overflow-x-auto border-b border-border/70 p-2.5 md:w-52 md:shrink-0 md:flex-col md:gap-1.5 md:border-b-0 md:border-e md:p-3"
          >
            {SECTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSection(item)}
                aria-current={section === item ? "page" : undefined}
                className={cn(
                  "xv-settings-nav-item xv-focus flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-all md:w-full md:text-start",
                  section === item
                    ? "is-active bg-active text-foreground"
                    : "text-muted-foreground hover:bg-hover hover:text-foreground",
                )}
              >
                {(() => {
                  return <SectionGlyph section={item} />;
                })()}
                <span>
                  {item === "contact"
                    ? lang === "ar"
                      ? "تواصل معي"
                      : "Contact me"
                    : t(`settings.${item}`)}
                </span>
              </button>
            ))}
          </div>

          <div
            key={section}
            className="xv-settings-content min-w-0 flex-1 overflow-y-auto p-4 sm:p-6"
          >
            {section === "general" && (
              <div className="flex flex-col gap-5">
                <Field label={t("settings.language")}>
                  <Choices<LanguageId>
                    value={profile.language}
                    options={["en", "ar"]}
                    labelFor={(option) => (option === "en" ? "English" : "العربية")}
                    onChange={(language) => void save({ language })}
                  />
                </Field>
                <Field label={t("settings.theme")}>
                  <Choices<ThemeChoice>
                    value={profile.theme}
                    options={["dark", "light", "system"]}
                    labelFor={(option) => t(`settings.theme.${option}`)}
                    onChange={(theme) => void save({ theme })}
                  />
                </Field>
              </div>
            )}

            {section === "ai" && (
              <div className="flex flex-col gap-5">
                <Field label={t("settings.defaultMode")}>
                  <Choices<ModeId>
                    value={profile.default_mode}
                    options={MODES.map((mode) => mode.id)}
                    labelFor={(option) => t(`mode.${option}`)}
                    onChange={(default_mode) => void save({ default_mode })}
                  />
                </Field>
                <Field label={t("settings.personality")}>
                  <Choices<PersonalityId>
                    value={profile.personality}
                    options={PERSONALITIES}
                    labelFor={(option) => t(`personality.${option}`)}
                    onChange={(personality) => void save({ personality })}
                  />
                </Field>
                {profile.personality === "custom" && (
                  <Field label={t("settings.customPersonality")}>
                    <textarea
                      value={custom}
                      rows={4}
                      onChange={(event) => setCustom(event.target.value)}
                      onBlur={() => void save({ custom_personality: custom })}
                      placeholder={t("settings.customPersonality.ph")}
                      className={cn(inputClass, "resize-y")}
                    />
                  </Field>
                )}
                <Field label={t("settings.responseStyle")}>
                  <Choices<ResponseStyleId>
                    value={profile.response_style}
                    options={RESPONSE_STYLES}
                    labelFor={(option) => t(`settings.style.${option}`)}
                    onChange={(response_style) => void save({ response_style })}
                  />
                </Field>
              </div>
            )}

            {section === "chat" && (
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm">{t("settings.enterToSend")}</span>
                  <Switch
                    checked={profile.enter_to_send}
                    onCheckedChange={(enter_to_send) => void save({ enter_to_send })}
                    aria-label={t("settings.enterToSend")}
                  />
                </div>
                <div className="rounded-2xl border border-border/70 bg-subtle/50 p-3.5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground">
                    <span className="grid h-7 w-7 place-items-center rounded-lg border border-border bg-surface text-brand">
                      <SectionGlyph section="chat" />
                    </span>
                    {lang === "ar" ? "سلوك مساحة العمل" : "Workspace behavior"}
                  </div>
                  {(
                    [
                      {
                        key: "autoScroll",
                        ar: "متابعة أحدث رسالة تلقائيًا",
                        en: "Follow the latest message automatically",
                        hintAr: "حافظ على عرض آخر رسالة أثناء الرد.",
                        hintEn: "Keep the newest message in view while XOVA replies.",
                      },
                      {
                        key: "showQuickTools",
                        ar: "إظهار أدوات المساعدة السريعة",
                        en: "Show quick helper tools",
                        hintAr: "اعرض أدوات الاقتراحات بجانب المحادثة.",
                        hintEn: "Show prompt helpers beside the conversation.",
                      },
                      {
                        key: "showExportButtons",
                        ar: "إظهار أزرار تصدير المحادثة",
                        en: "Show conversation export actions",
                        hintAr: "إظهار TXT وMarkdown وZIP أعلى المحادثة.",
                        hintEn: "Show TXT, Markdown and ZIP actions above the chat.",
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 border-t border-border/60 py-3 first:border-0 first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium">
                          {lang === "ar" ? item.ar : item.en}
                        </span>
                        <span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">
                          {lang === "ar" ? item.hintAr : item.hintEn}
                        </span>
                      </span>
                      <Switch
                        checked={workspacePreferences[item.key]}
                        onCheckedChange={(checked) =>
                          onWorkspacePreferencesChange({ [item.key]: checked })
                        }
                        aria-label={lang === "ar" ? item.ar : item.en}
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="text-sm font-medium">{t("settings.history")}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{t("settings.history.desc")}</p>
                  <button
                    type="button"
                    onClick={onDeleteConversation}
                    className="xv-focus mt-3 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    {t("settings.clearHistory")}
                  </button>
                </div>
              </div>
            )}

            {section === "appearance" && (
              <div className="flex flex-col gap-5">
                <Field label={t("settings.theme")}>
                  <Choices<ThemeChoice>
                    value={profile.theme}
                    options={["dark", "light", "system"]}
                    labelFor={(option) => t(`settings.theme.${option}`)}
                    onChange={(theme) => void save({ theme })}
                  />
                </Field>
                <Field
                  label={lang === "ar" ? "وضع العرض" : "Display layout"}
                  description={
                    lang === "ar"
                      ? "اختار شكل الواجهة بنفسك، أو سيبها تلقائي حسب حجم الشاشة."
                      : "Choose the interface layout, or let XOVA adapt to your screen."
                  }
                >
                  <Choices<DeviceLayoutPreference>
                    value={deviceLayoutPreference}
                    options={["auto", "mobile", "tablet", "desktop"]}
                    labelFor={(option) =>
                      lang === "ar"
                        ? (
                            {
                              auto: "تلقائي",
                              mobile: "موبايل",
                              tablet: "تابلت",
                              desktop: "كمبيوتر",
                            } as const
                          )[option]
                        : (
                            {
                              auto: "Auto",
                              mobile: "Mobile",
                              tablet: "Tablet",
                              desktop: "Desktop",
                            } as const
                          )[option]
                    }
                    onChange={onDeviceLayoutChange}
                  />
                </Field>
              </div>
            )}

            {section === "account" && (
              <div className="flex flex-col gap-4">
                <Field
                  label={t("settings.displayName")}
                  description={t("settings.displayName.help")}
                >
                  <input
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={48}
                    placeholder={t("settings.displayName.placeholder")}
                    className={inputClass}
                  />
                </Field>
                <Field label={t("settings.username")}>
                  <input
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label={t("settings.avatar")}>
                  <input
                    value={avatar}
                    onChange={(event) => setAvatar(event.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label={t("settings.email")}>
                  <input
                    value={email}
                    readOnly
                    className={cn(inputClass, "text-muted-foreground")}
                  />
                </Field>
                <button
                  type="button"
                  onClick={() =>
                    void save({
                      display_name: displayName.trim() || null,
                      username: username.trim() || null,
                      avatar_url: avatar.trim() || null,
                    })
                  }
                  className="xv-focus self-start rounded-lg bg-brand px-3.5 py-2 text-xs font-medium text-brand-foreground hover:opacity-90"
                >
                  {t("settings.save")}
                </button>
              </div>
            )}

            {section === "privacy" && (
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl border border-border/70 bg-subtle/50 p-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    {lang === "ar" ? "بياناتك في XOVA" : "Your data in XOVA"}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-muted-foreground">
                    {lang === "ar"
                      ? "بيانات الحساب وتفضيلاتك ومحادثاتك بتتحفظ في حسابك على Supabase عشان تقدر ترجع لها بعد تسجيل الدخول."
                      : "Your account details, preferences and conversations are stored in your Supabase account so you can access them after signing in."}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-border/70 p-4">
                    <h4 className="text-xs font-semibold text-foreground">
                      {lang === "ar" ? "المعلومات المحفوظة" : "Stored information"}
                    </h4>
                    <p className="mt-2 text-xs leading-6 text-muted-foreground">
                      {lang === "ar"
                        ? "بيانات الملف الشخصي، إعداداتك، المحادثات، وسجلات الصور التي تنشئها."
                        : "Profile details, settings, conversations and records of images you create."}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border/70 p-4">
                    <h4 className="text-xs font-semibold text-foreground">
                      {lang === "ar" ? "معالجة الطلبات" : "Request processing"}
                    </h4>
                    <p className="mt-2 text-xs leading-6 text-muted-foreground">
                      {lang === "ar"
                        ? "الرسائل وأوصاف الصور المطلوبة تُرسل إلى مزود الذكاء الاصطناعي اللازم لتنفيذ الطلب. البحث يستخدم Tavily عند تفعيله."
                        : "Messages and image prompts are sent to the AI provider needed to fulfil the request. Web search uses Tavily when enabled."}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-border/70 p-4">
                  <h4 className="text-xs font-semibold text-foreground">
                    {lang === "ar" ? "التحكم في بياناتك" : "Your controls"}
                  </h4>
                  <ul className="mt-2 list-disc space-y-2 ps-5 text-xs leading-6 text-muted-foreground">
                    <li>
                      {lang === "ar"
                        ? "تقدر تحذف المحادثة الحالية من قسم المحادثة، أو تحذف الصور من مكتبتك."
                        : "You can delete the current conversation from Chat settings, or delete images from your library."}
                    </li>
                    <li>
                      {lang === "ar"
                        ? "تقدر تعدّل بيانات ملفك الشخصي من قسم الحساب."
                        : "You can update your profile details in Account settings."}
                    </li>
                    <li>
                      {lang === "ar"
                        ? "حذف الحساب بالكامل مش متاح من الإعدادات حاليًا؛ متستخدمش حذف المحادثة باعتباره حذفًا للحساب."
                        : "Full account deletion is not currently available in Settings; deleting a conversation does not delete your account."}
                    </li>
                  </ul>
                </div>
                <p className="text-[11px] leading-5 text-muted-foreground">
                  {lang === "ar"
                    ? "ماتدخلش كلمات مرور أو مفاتيح API أو بيانات سرية في المحادثات."
                    : "Do not enter passwords, API keys or other secrets in conversations."}
                </p>
              </div>
            )}

            {section === "contact" && (
              <div className="xv-settings-contact flex flex-col gap-5">
                <div>
                  <h3 className="text-base font-bold">
                    {lang === "ar" ? "تواصل معي" : "Contact me"}
                  </h3>
                  <p className="mt-1 max-w-xl text-xs leading-6 text-muted-foreground">
                    {lang === "ar"
                      ? "قنوات التواصل الرسمية الخاصة بمشروع XOVA."
                      : "Official contact channels for the XOVA project."}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <article className="xv-settings-contact-card flex min-w-0 items-center gap-3 rounded-2xl border p-4">
                    <span className="xv-settings-contact-icon is-whatsapp grid h-12 w-12 shrink-0 place-items-center rounded-xl">
                      <XovaGlyph name="chat" className="h-6 w-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">WhatsApp</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                        {lang === "ar" ? "قناة واتساب للمشروع" : "Project WhatsApp channel"}
                      </span>
                    </span>
                    <span className="xv-settings-contact-status rounded-full px-2 py-1 text-[10px] font-semibold">
                      {lang === "ar" ? "غير مفعّل" : "Not set"}
                    </span>
                  </article>

                  <article className="xv-settings-contact-card flex min-w-0 items-center gap-3 rounded-2xl border p-4">
                    <span className="xv-settings-contact-icon is-email grid h-12 w-12 shrink-0 place-items-center rounded-xl">
                      <XovaGlyph name="mail" className="h-6 w-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">Gmail</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                        {lang === "ar" ? "بريد إلكتروني للمشروع" : "Project email address"}
                      </span>
                    </span>
                    <span className="xv-settings-contact-status rounded-full px-2 py-1 text-[10px] font-semibold">
                      {lang === "ar" ? "غير مفعّل" : "Not set"}
                    </span>
                  </article>
                </div>

                <div className="xv-settings-contact-note rounded-2xl border px-4 py-3 text-xs leading-6 text-muted-foreground">
                  {lang === "ar"
                    ? "للحفاظ على الخصوصية، استخدم رقم واتساب وبريدًا مخصصين للتواصل العام مع المشروع، وبموافقة ولي أمرك. مش هننشر بياناتك الشخصية على الموقع."
                    : "For privacy, use dedicated public project contact details with a parent or guardian's approval. Personal contact details should not be published here."}
                </div>
              </div>
            )}

            {section === "about" && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-semibold">{t("app.name")}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {t("settings.about.desc")}
                  </p>
                </div>
                <DeveloperSignature variant="about" />
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
