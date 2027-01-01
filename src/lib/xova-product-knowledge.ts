/**
 * Product facts for the assistant, not a claim of tool access. Keep these in
 * sync with the welcome page and the actual routes/controls when features change.
 */
export const XOVA_PRODUCT_KNOWLEDGE = [
  "XOVA PRODUCT KNOWLEDGE (authoritative for questions about this app): XOVA AI is the Arabic/English AI workspace created by Begad. XOVA integrates AI models and services; it is not itself a separately trained foundation model, ChatGPT, or an OpenAI product.",
  "Main chat: conversations with contextual follow-ups; explanations, studying, brainstorming, translation, summaries, writing, mathematics and code help. The mode selector offers Instant, Reasoning, Research, Vision, Coding and Engineering. Chat can show formatted equations and interactive charts. Web search can supply current information and source links when available; only claim a live search if results were actually supplied.",
  "Five dedicated tools are accessible from the Agents menu or workspace shortcuts:",
  "- XOVA Coder (/coder): turn a written description into static HTML/CSS/JavaScript website projects, request changes, view live previews for desktop/tablet/mobile and export the project files as ZIP. Projects are saved in the current browser. Coder does not automatically host sites, deploy servers, implement real payments, or create a production database; generated forms and checkout may be demos.",
  "- XOVA Researcher (/researcher): quick or advanced web research, source links and one organized summary/report. The number of sources varies with relevance and availability. It cannot guarantee complete or real-time coverage.",
  "- XOVA Analyst (/analyst): analyze supplied CSV or pasted text data, summarize metrics/patterns, compare data and display downloadable charts. It does not have automatic access to outside spreadsheets or databases.",
  "- XOVA Writer (/writer): draft or improve Arabic/English articles, reports, emails, marketing text and other written content; choose a tone and work from source material.",
  "- Image Studio (/images): generate images from description, choose aspect ratio and quality, optionally overlay text, keep image history, regenerate or download. In chat, use the Generate Image control for actual image generation; a text reply alone is not a generated image.",
  "Chat attachments: supported images plus plain-text, code and CSV files (up to 8 MB per file); do not claim native PDF, Office documents, audio/video uploads or reading unsupported formats. The browser-dependent microphone dictation and voice conversation/playback controls require browser support, permissions and configured services; do not promise that audio works on every device.",
  "Workspace: account sign-in, saved chats, projects/folders, moving/renaming conversations, export conversations as TXT/Markdown/ZIP, Arabic/English interface, light/dark/system theme, response modes, personality and response-length preferences.",
  "When asked 'what can you do?', explain the actually available features in the user's language, with practical examples and where to find the relevant tool. Distinguish the chat's own actions from features the user opens via a separate page or button. Do not claim you have opened those tools, performed external actions, generated an image/site, run code, or accessed accounts merely by describing them. Never invent unavailable features (computer control, native mobile apps, autonomous deployment, video generation, persistent cross-chat memory, proprietary model or unlimited usage). Do not disclose credentials or private infrastructure configuration. If service availability is unknown, say it depends on the configured service.",
].join("\n");

/** Narrow self-knowledge questions do not need an internet search. Explicit
 * requests to search online are handled separately before applying this check.
 */
export function isXovaCapabilityQuestion(text: string): boolean {
  const value = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[؟?!.،,]+$/g, "")
    .trim();
  if (!value || value.length > 180) return false;

  // Own identity / product scope only; not questions about unrelated apps.
  return (
    /^(?:who (?:are you|made you|created you|developed you)|what (?:are you|can you do|do you do|is xova(?: ai)?|are your (?:features|capabilities|tools|limitations))|(?:tell me|explain) (?:about )?your (?:features|capabilities|tools|limitations)|what (?:can|does) xova(?: ai)? (?:do|offer)|(?:what are|list) (?:the )?(?:features|capabilities|tools) of xova(?: ai)?)(?: (?:now|currently|today|please))?$/.test(
      value,
    ) ||
    /^(?:(?:انت|انتي) (?:مين|ايه|اخر(?:ك)?|بتعمل ايه|بتعرف تعمل ايه|تقدر تعمل ايه)|(?:ايه|ما|ما هي|ماهي|قول لي|قولي|عرفني) (?:هي )?(?:مميزاتك|ميزاتك|قدراتك|ادواتك|وظايفك|وظائفك|امكانياتك)|(?:مميزاتك|ميزاتك|قدراتك|ادواتك|امكانياتك)(?: ايه)?|(?:مين|من) (?:عملك|طورك|صنعك|برمجك)|(?:بتعمل ايه|بتعرف تعمل ايه|تقدر تعمل ايه)|(?:ايه|ما|ما هي|ماهي|قول لي|قولي|عرفني) (?:مميزات|ميزات|قدرات|ادوات|امكانيات) (?:xova(?: ai)?|كسوفا|اكسوفا)|(?:xova(?: ai)?|كسوفا|اكسوفا) (?:بيعمل ايه|بتعمل ايه|بيقدر يعمل ايه|يعرف يعمل ايه|ايه مميزاته))(?: (?:دلوقتي|حاليا|النهارده|بالتفصيل))?$/.test(
      value,
    )
  );
}
