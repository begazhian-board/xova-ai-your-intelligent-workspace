/* eslint-disable prettier/prettier */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FileText, Image as ImageIcon, Loader2, Mic, MicOff, Table2, Volume2, X } from "lucide-react";
import { toast } from "sonner";
import { ModeSelector } from "./ModeSelector";
import { XovaGlyph } from "./XovaGlyph";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  classifyFile,
  formatBytes,
  MAX_ATTACHMENT_BYTES,
  newId,
  type Attachment,
  type ModeId,
} from "@/lib/xova";

type Status = "idle" | "submitted" | "streaming" | "generating";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechText(content: string) {
  return content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_`>#~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface ComposerProps {
  mode: ModeId;
  onModeChange: (mode: ModeId) => void;
  status: Status;
  enterToSend: boolean;
  imageMode: boolean;
  onToggleImageMode: () => void;
  onSend: (text: string, attachments: Attachment[]) => void;
  onGenerateImage: (prompt: string) => void;
  onStop: () => void;
  assistantResponse: { id: string; content: string } | null;
  accessToken: string | null;
  /** Text pushed in from a suggestion or an edit action. */
  seedText?: string | null;
  onSeedConsumed?: () => void;
}

function AttachmentIcon({ kind }: { kind: Attachment["kind"] }) {
  if (kind === "image") return <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />;
  if (kind === "data") return <Table2 className="h-3.5 w-3.5" aria-hidden="true" />;
  return <FileText className="h-3.5 w-3.5" aria-hidden="true" />;
}

export function Composer({
  mode,
  onModeChange,
  status,
  enterToSend,
  imageMode,
  onToggleImageMode,
  onSend,
  onGenerateImage,
  onStop,
  assistantResponse,
  accessToken,
  seedText,
  onSeedConsumed,
}: ComposerProps) {
  const { t, dir, lang } = useI18n();
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [dragging, setDragging] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceConversation, setVoiceConversation] = useState(false);
  const [speakingReply, setSpeakingReply] = useState(false);
  const [voicePickerOpen, setVoicePickerOpen] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [voiceMuted, setVoiceMuted] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechAbortRef = useRef<AbortController | null>(null);
  const voiceConversationRef = useRef(false);
  const voiceMutedRef = useRef(false);
  const statusRef = useRef(status);
  const turnSubmittedRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const wasBusyRef = useRef(false);
  const lastSpokenResponseIdRef = useRef<string | null>(assistantResponse?.id ?? null);

  const busy = status !== "idle";

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
      setSelectedVoiceURI((current) => current || voices.find((voice) => voice.lang.toLowerCase().startsWith(lang))?.voiceURI || voices[0]?.voiceURI || "");
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, [lang]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    voiceConversationRef.current = voiceConversation;
  }, [voiceConversation]);

  const stopRecognition = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.stop();
    setListening(false);
  }, []);

  const startRecognition = useCallback(
    (conversationMode: boolean) => {
      if (recognitionRef.current) return;
      if (conversationMode && (!voiceConversationRef.current || voiceMutedRef.current || statusRef.current !== "idle")) {
        return;
      }

      const speechWindow = window as typeof window & {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      };
      const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (!Recognition) {
        toast.error(t("err.voiceUnsupported"));
        if (conversationMode) {
          voiceConversationRef.current = false;
          setVoiceConversation(false);
        }
        return;
      }

      const recognition = new Recognition();
      recognition.lang = lang === "ar" ? "ar-EG" : "en-US";
      recognition.interimResults = false;
      recognition.continuous = false;
      turnSubmittedRef.current = false;

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result?.[0]?.transcript ?? "")
          .join(" ")
          .trim();
        if (!transcript) return;

        if (conversationMode && voiceConversationRef.current) {
          turnSubmittedRef.current = true;
          onSend(transcript, []);
        } else {
          setValue((current) => (current ? current + " " + transcript : transcript));
        }
      };

      recognition.onerror = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setListening(false);
        if (conversationMode) {
          voiceConversationRef.current = false;
          setVoiceConversation(false);
        }
        toast.error(t("err.generic"));
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setListening(false);
        if (conversationMode && voiceConversationRef.current && !turnSubmittedRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (voiceConversationRef.current && statusRef.current === "idle") {
              startRecognition(true);
            }
          }, 350);
        }
      };

      recognitionRef.current = recognition;
      setListening(true);
      try {
        recognition.start();
      } catch {
        recognitionRef.current = null;
        setListening(false);
        if (conversationMode) {
          voiceConversationRef.current = false;
          setVoiceConversation(false);
        }
        toast.error(t("err.generic"));
      }
    },
    [lang, onSend, t, voiceMuted],
  );

  const toggleVoice = () => {
    if (voiceConversation) return;
    if (listening) {
      stopRecognition();
      return;
    }
    startRecognition(false);
  };

  const toggleVoiceConversation = () => {
    if (voiceConversation) {
      voiceConversationRef.current = false;
      setVoiceConversation(false);
      stopRecognition();
      speechAbortRef.current?.abort();
      speechAbortRef.current = null;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setSpeakingReply(false);
      return;
    }
    if (busy || imageMode) return;

    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    if (!(speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition)) {
      toast.error(t("err.voiceUnsupported"));
      return;
    }
    // Prime browser audio during the user's tap so the generated reply can autoplay.
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    audio.muted = true;
    audio.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
    void audio.play().then(() => {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
    }).catch(() => {
      audio.muted = false;
    });

    if (listening) stopRecognition();
    lastSpokenResponseIdRef.current = assistantResponse?.id ?? null;
    wasBusyRef.current = false;
    voiceConversationRef.current = true;
    setVoiceConversation(true);
    // Start from the click handler so the browser can request microphone permission
    // while the user gesture is still active.
    startRecognition(true);
  };

  useEffect(() => {
    if (!voiceConversation) return;

    if (voiceMuted) {
      stopRecognition();
      return;
    }

    if (status !== "idle") {
      wasBusyRef.current = true;
      stopRecognition();
      return;
    }

    const response = assistantResponse;
    if (
      response?.id &&
      response.id !== lastSpokenResponseIdRef.current &&
      response.content.trim()
    ) {
      lastSpokenResponseIdRef.current = response.id;
      wasBusyRef.current = false;
      stopRecognition();

      const speechText = getSpeechText(response.content);
      if (!speechText || !accessToken) {
        if (!accessToken) toast.error(lang === "ar" ? "تعذر تأمين الاتصال الصوتي. أعد تسجيل الدخول." : "Voice authentication failed. Please sign in again.");
        startRecognition(true);
        return;
      }

      const controller = new AbortController();
      speechAbortRef.current?.abort();
      speechAbortRef.current = controller;
      setSpeakingReply(true);

      void fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + accessToken,
        },
        body: JSON.stringify({
          text: speechText.slice(0, 5000),
          language: lang === "ar" ? "ar-EG" : "en-US",
        }),
        signal: controller.signal,
      })
        .then(async (audioResponse) => {
          if (!audioResponse.ok) throw new Error("TTS request failed");
          const audioBlob = await audioResponse.blob();
          if (!audioBlob.size) throw new Error("Empty TTS response");
          if (controller.signal.aborted || !voiceConversationRef.current || voiceMutedRef.current) return;
          const audio = audioRef.current ?? new Audio();
          audioRef.current = audio;
          audio.pause();
          audio.src = URL.createObjectURL(audioBlob);
          audio.onended = () => {
            URL.revokeObjectURL(audio.src);
            setSpeakingReply(false);
            if (voiceConversationRef.current && !voiceMutedRef.current) {
              window.setTimeout(() => startRecognition(true), 250);
            }
          };
          audio.onerror = () => {
            URL.revokeObjectURL(audio.src);
            setSpeakingReply(false);
            toast.error(lang === "ar" ? "تعذر تشغيل الرد الصوتي." : "Could not play the voice reply.");
            if (voiceConversationRef.current && !voiceMutedRef.current) {
              window.setTimeout(() => startRecognition(true), 350);
            }
          };
          await audio.play();
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.warn("[XOVA voice] Fish Audio request failed:", error);
          setSpeakingReply(false);
          toast.error(lang === "ar" ? "تعذر إنشاء الرد الصوتي حاليًا." : "Voice generation is temporarily unavailable.");
          if (voiceConversationRef.current && !voiceMutedRef.current) {
            window.setTimeout(() => startRecognition(true), 350);
          }
        });
      return;
    }

    if (wasBusyRef.current) {
      wasBusyRef.current = false;
      startRecognition(true);
      return;
    }

    if (!recognitionRef.current && !speakingReply && !window.speechSynthesis?.speaking) {
      startRecognition(true);
    }
  }, [
    assistantResponse,
    accessToken,
    lang,
    speakingReply,
    startRecognition,
    status,
    stopRecognition,
    voiceConversation,
    voiceMuted,
  ]);

  useEffect(
    () => () => {
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.stop();
      voiceConversationRef.current = false;
      speechAbortRef.current?.abort();
      speechAbortRef.current = null;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (status === "idle" && !voiceConversation) textareaRef.current?.focus();
  }, [status, voiceConversation]);

  useEffect(() => {
    if (!seedText) return;
    setValue(seedText);
    textareaRef.current?.focus();
    onSeedConsumed?.();
  }, [seedText, onSeedConsumed]);

  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 240)}px`;
  }, [value]);

  const addFiles = async (files: FileList | File[]) => {
    const next: Attachment[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        toast.error(t("err.tooLarge"), { description: file.name });
        continue;
      }
      const kind = classifyFile(file);
      if (kind === "unsupported") {
        toast.error(t("err.unsupported"), { description: file.name });
        continue;
      }
      try {
        const attachment: Attachment = {
          id: newId(),
          name: file.name,
          mime: file.type || "application/octet-stream",
          size: file.size,
          kind,
        };
        if (kind === "image") {
          attachment.dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          });
        } else {
          attachment.text = await file.text();
        }
        next.push(attachment);
      } catch {
        toast.error(t("err.upload"), { description: file.name });
      }
    }
    if (next.length > 0) {
      setAttachments((current) => [...current, ...next]);
      toast.success(t("toast.attached"));
    }
  };

  const submit = () => {
    const text = value.trim();
    if (busy) return;
    if (imageMode) {
      if (!text) return;
      onGenerateImage(text);
      setValue("");
      return;
    }
    if (!text && attachments.length === 0) return;
    onSend(text, attachments);
    setValue("");
    setAttachments([]);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const send = enterToSend
      ? event.key === "Enter" && !event.shiftKey
      : event.key === "Enter" && (event.metaKey || event.ctrlKey);
    if (send) {
      event.preventDefault();
      submit();
    }
  };

  const onPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files ?? []);
    if (files.length > 0) {
      event.preventDefault();
      void addFiles(files);
    }
  };

  return (
    voicePickerOpen ? createPortal((
      <section className="xv-voice-room fixed inset-0 z-[2147483647] flex min-h-[100dvh] flex-col items-center justify-center overflow-y-auto px-5 py-8" dir={dir}>
        <div className="xv-voice-picker w-full max-w-md rounded-3xl p-6 sm:p-8">
          <div className="mb-7 text-center">
            <div className="xv-voice-picker-orb mx-auto mb-5" />
            <h2 className="text-2xl font-semibold text-white">{lang === "ar" ? "اختار صوت XOVA" : "Choose a voice"}</h2>
            <p className="mt-2 text-sm text-white/65">{lang === "ar" ? "اختار الصوت اللي تحب تسمع ردود XOVA بيه" : "Choose how you want XOVA to sound."}</p>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {availableVoices.filter((voice) => lang === "ar" ? voice.lang.toLowerCase().startsWith("ar") : voice.lang.toLowerCase().startsWith("en")).map((voice) => (
              <button key={voice.voiceURI} type="button" onClick={() => setSelectedVoiceURI(voice.voiceURI)} className={cn("flex w-full items-center justify-between rounded-xl border px-4 py-3 text-start text-sm transition-colors", selectedVoiceURI === voice.voiceURI ? "border-sky-400 bg-sky-400/15 text-white" : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10")}>
                <span><span className="block font-medium">{voice.name}</span><span className="mt-0.5 block text-xs text-white/45">{voice.lang}</span></span>
                {selectedVoiceURI === voice.voiceURI && <span aria-hidden="true">✓</span>}
              </button>
            ))}
            {availableVoices.filter((voice) => lang === "ar" ? voice.lang.toLowerCase().startsWith("ar") : voice.lang.toLowerCase().startsWith("en")).length === 0 && (
              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-center text-sm text-white/70">{lang === "ar" ? "مفيش أصوات مناسبة متاحة على الجهاز. هنستخدم الصوت الافتراضي." : "No matching voices are available on this device. The default voice will be used."}</p>
            )}
          </div>
          <div className="mt-4 flex gap-3">
            <button type="button" disabled={!selectedVoiceURI} onClick={() => { const voice = availableVoices.find((item) => item.voiceURI === selectedVoiceURI); const sample = new SpeechSynthesisUtterance(lang === "ar" ? "أهلاً، أنا كسوفا. جاهز أسمعك وأرد عليك." : "Hello, I am XOVA. I am ready to listen and reply."); if (voice) sample.voice = voice; sample.lang = lang === "ar" ? "ar-EG" : "en-US"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(sample); }} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-3 text-sm font-semibold text-white/85 disabled:opacity-40"><Volume2 className="h-4 w-4" />{lang === "ar" ? "تجربة الصوت" : "Preview voice"}</button>
          </div>
          <div className="mt-3 flex gap-3">
            <button type="button" onClick={() => { window.speechSynthesis.cancel(); setVoicePickerOpen(false); }} className="flex-1 rounded-full border border-white/15 px-4 py-3 text-sm font-semibold text-white/75">{lang === "ar" ? "إلغاء" : "Cancel"}</button>
            <button type="button" onClick={() => { window.speechSynthesis.cancel(); setVoicePickerOpen(false); setVoiceMuted(false); voiceMutedRef.current = false; voiceConversationRef.current = true; setVoiceConversation(true); lastSpokenResponseIdRef.current = assistantResponse?.id ?? null; wasBusyRef.current = false; startRecognition(true); }} className="flex-1 rounded-full bg-white px-4 py-3 text-sm font-semibold text-slate-950">{lang === "ar" ? "ابدأ المحادثة" : "Start conversation"}</button>
          </div>
        </div>
      </section>
    ), document.body) : voiceConversation ? createPortal((
      <section className="xv-voice-room fixed inset-0 z-[2147483647] flex min-h-[100dvh] flex-col items-center justify-between overflow-hidden px-5 py-7 sm:py-10" dir={dir} aria-label={t("composer.voiceChatStop")}>
        <div className="flex w-full max-w-5xl items-center justify-between">
          <span className="text-sm font-semibold tracking-wide text-slate-700 dark:text-slate-200">XOVA</span>
          <button type="button" onClick={toggleVoiceConversation} aria-label={t("composer.voiceChatStop")} title={t("composer.voiceChatStop")} className="xv-voice-close grid h-10 w-10 place-items-center rounded-full"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex w-full flex-1 flex-col items-center justify-center gap-9 py-8">
          <div className={cn("xv-voice-orb", listening && "is-listening", speakingReply && "is-speaking", busy && "is-thinking")} role="img" aria-label={speakingReply ? t("state.speaking") : busy ? t("state.voiceThinking") : t("state.listening")}>
            <span className="xv-voice-orb-core" /><span className="xv-voice-orb-ring xv-voice-orb-ring-one" /><span className="xv-voice-orb-ring xv-voice-orb-ring-two" />
          </div>
          <div className="text-center" aria-live="polite">
            <p className="text-xl font-semibold tracking-tight text-slate-800 dark:text-white sm:text-2xl">{speakingReply ? t("state.speaking") : busy ? t("state.voiceThinking") : voiceMuted ? (lang === "ar" ? "المايك مكتوم" : "Microphone muted") : listening ? t("state.listening") : t("state.voiceReady")}</p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{lang === "ar" ? "اتكلم، وكسوفا هيسمعك ويرد عليك صوتيًا" : "Speak naturally. XOVA will listen and reply aloud."}</p>
          </div>
        </div>
        <div className="flex w-full max-w-5xl items-center justify-center gap-4 pb-2">
          <button type="button" aria-label={voiceMuted ? (lang === "ar" ? "تشغيل المايك" : "Unmute microphone") : (lang === "ar" ? "كتم المايك" : "Mute microphone")} onClick={() => { const next = !voiceMutedRef.current; voiceMutedRef.current = next; setVoiceMuted(next); if (next) stopRecognition(); else startRecognition(true); }} className={cn("xv-voice-close grid h-12 w-12 place-items-center rounded-full", voiceMuted && "text-rose-300")}>{voiceMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}</button>
          <button type="button" onClick={toggleVoiceConversation} className="xv-voice-end inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"><X className="h-4 w-4" />{t("composer.voiceChatStop")}</button>
        </div>
      </section>
    ), document.body) : (
    <div className="xv-composer-wrap px-4 pb-4 sm:px-6 sm:pb-5 xl:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (event.dataTransfer.files.length > 0) void addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "xv-composer rounded-[1.4rem] border bg-composer transition-[border-color,box-shadow] duration-200",
            dragging ? "border-brand" : "border-border focus-within:border-brand/50",
          )}
        >
          {dragging && (
            <p className="px-4 pt-3 text-xs font-medium text-brand">{t("composer.dropHere")}</p>
          )}

          {attachments.length > 0 && (
            <ul className="flex flex-wrap gap-2 px-3 pt-3">
              {attachments.map((attachment) => (
                <li
                  key={attachment.id}
                  className="group flex min-w-0 max-w-[15rem] items-center gap-2 rounded-lg border border-border bg-subtle px-2 py-1.5"
                >
                  {attachment.kind === "image" && attachment.dataUrl ? (
                    <img
                      src={attachment.dataUrl}
                      alt={attachment.name}
                      className="h-7 w-7 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-elevated text-brand">
                      <AttachmentIcon kind={attachment.kind} />
                    </span>
                  )}
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-xs font-medium">{attachment.name}</span>
                    <span className="text-xxs text-muted-foreground">
                      {formatBytes(attachment.size)}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`${t("nav.close")} ${attachment.name}`}
                    onClick={() =>
                      setAttachments((current) => current.filter((a) => a.id !== attachment.id))
                    }
                    className="xv-focus ms-1 rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <label className="sr-only" htmlFor="xova-composer">
            {imageMode ? t("composer.imagePlaceholder") : t("composer.placeholder")}
          </label>
          <textarea
            id="xova-composer"
            ref={textareaRef}
            value={value}
            rows={1}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={imageMode ? t("composer.imagePlaceholder") : t("composer.placeholder")}
            className="max-h-60 w-full resize-none bg-transparent px-5 pb-2 pt-4 text-[0.95rem] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />

          <div className="flex items-center gap-1.5 px-3 pb-3 pt-1">
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                if (event.target.files) void addFiles(event.target.files);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              aria-label={t("composer.attach")}
              title={t("composer.attach")}
              onClick={() => fileRef.current?.click()}
              className="xv-focus grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-hover hover:text-foreground"
            >
              <XovaGlyph name="attach" className="h-4 w-4" />
            </button>

            {!imageMode && <ModeSelector mode={mode} onChange={onModeChange} />}

            <button
              type="button"
              aria-pressed={imageMode}
              aria-label={t("composer.generate")}
              title={t("composer.generate")}
              onClick={onToggleImageMode}
              disabled={voiceConversation}
              className={cn(
                "xv-focus inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors",
                imageMode
                  ? "bg-brand text-brand-foreground"
                  : "text-muted-foreground hover:bg-hover hover:text-foreground",
              )}
            >
              <XovaGlyph name="image" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("composer.generate")}</span>
            </button>

            <span className="ms-auto flex items-center gap-1.5">
              <button
                type="button"
                aria-label={t("composer.voice")}
                title={t("composer.voice")}
                aria-pressed={listening}
                onClick={toggleVoice}
                disabled={voiceConversation || busy}
                className={cn(
                  "xv-focus grid h-8 w-8 place-items-center rounded-lg transition-colors disabled:opacity-35",
                  listening
                    ? "bg-destructive/15 text-destructive"
                    : "text-muted-foreground hover:bg-hover hover:text-foreground",
                )}
              >
                <XovaGlyph name="mic" className="h-4 w-4" />
              </button>

              <button
                type="button"
                aria-label={
                  voiceConversation ? t("composer.voiceChatStop") : t("composer.voiceChatStart")
                }
                title={
                  voiceConversation ? t("composer.voiceChatStop") : t("composer.voiceChatStart")
                }
                aria-pressed={voiceConversation}
                onClick={toggleVoiceConversation}
                disabled={imageMode || (busy && !voiceConversation)}
                className={cn(
                  "xv-focus inline-flex h-9 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-35",
                  voiceConversation
                    ? "border-brand/40 bg-brand-soft text-brand shadow-[0_0_0_3px_hsl(var(--brand)/0.08)]"
                    : "border-border bg-elevated text-foreground hover:border-brand/40 hover:bg-hover",
                )}
              >
                <XovaGlyph
                  name="voice"
                  className={cn("h-4 w-4 shrink-0", voiceConversation && listening && "animate-pulse")}
                />
                <span>{lang === "ar" ? "محادثة صوتية" : "Voice chat"}</span>
              </button>

              {busy ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label={t("composer.stop")}
                  title={t("composer.stop")}
                  className="xv-focus grid h-9 w-9 place-items-center rounded-xl bg-elevated text-foreground transition-colors hover:bg-hover"
                >
                  {status === "generating" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <XovaGlyph name="stop" className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  disabled={!value.trim() && attachments.length === 0}
                  aria-label={t("composer.send")}
                  title={t("composer.send")}
                  className="xv-focus grid h-9 w-9 place-items-center rounded-xl bg-brand text-brand-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <XovaGlyph name="send" className="h-4 w-4" />
                </button>
              )}
            </span>
          </div>
        </div>

        <p className="mt-2.5 text-center text-[11px] text-faint" aria-live="polite">
          {voiceConversation
            ? speakingReply
              ? t("state.speaking")
              : busy
                ? t("state.voiceThinking")
                : listening
                  ? t("state.listening")
                  : t("state.voiceReady")
            : listening
              ? t("state.listening")
              : enterToSend
                ? t("composer.hint")
                : t("composer.hintCtrl")}
        </p>
        <p dir={dir} className="mt-1 px-1 text-end text-[10px] leading-relaxed text-faint">
          {t("composer.disclaimer")}
        </p>
      </div>
    </div>
    )
  );
}
