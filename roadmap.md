# Roadmap

- [done] Fix chat reliability: Gemini free quota exhausted → per-model fallback chain (gemini-3.8-flash → 3.7-flash → 3.1-flash-lite → Lovable gateway). Verified: chat replies again.
- [done] Watermark on generated images: "XOVA AI" badge on studio + chat display, baked into downloaded PNG via canvas.
- [done] Chat internet access: direct Gemini `gemini-2.5-flash` with Google Search grounding, real returned source links, and no Lovable AI Gateway fallback.
- [done] Current chat repair: use Google-recommended Gemini 3.8 Flash, add Lovable Gateway fallback for pre-output Gemini failures, preserve verified Google grounding citations, and add clear reasoning/research notices when grounded links are unavailable.
- [blocked] Live provider verification: current Gemini key returns 429 quota exhausted and Lovable Gateway returns 402 insufficient credits; end-to-end answer and fresh-source verification require restored provider access.
- [done] Image provider cleanup: removed Pollinations; image creation uses the existing Lovable, Hugging Face (when configured), and Gemini providers, with a clear failure instead of unrelated output.
- [ ] Pending from notes file (not started): landing page, text logo, settings page for user's own AI keys

## Current audit
- [done] Validate and bound chat/coder/image requests; log provider status only; use caller-scoped image storage and fail closed on rate-count errors.
- [done] Add restrictive message/conversation ownership policies without changing existing data.
- [done] Fix lint errors and update obsolete tests to the current direct-Gemini/Tavily behavior.
- [blocked] Owner must update platform-managed .gitignore to ignore .env and .env.* except .env.example; the platform refused edits. Tracked .env contains public configuration only.
- [blocked] Image generation needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the actual image server runtime; not configured here. No paid provider generation was attempted.
- [blocked] Deep security scan requires the Lovable editor; unavailable in this session.
