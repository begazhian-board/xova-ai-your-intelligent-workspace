import type { AIProviderConfig } from "./ai-provider.server";
import type { ModeId } from "./xova";

/** Fast text modes use the low-latency Cloudflare model. Complex and image
 * tasks retain the configured model; third-party endpoints are unchanged. */
export function chatCompletionOptions(
  config: AIProviderConfig,
  mode: ModeId,
  maxTokens: number,
  hasImage: boolean,
) {
  const endpoint = new URL(config.endpoint);
  const direct =
    endpoint.hostname === "api.cloudflare.com" &&
    /^\/client\/v4\/accounts\/[^/]+\/ai\/v1\/chat\/completions$/.test(endpoint.pathname);
  const fast = direct && (mode === "instant" || mode === "research") && !hasImage;
  const model = fast ? "@cf/google/gemma-4-26b-a4b-it" : config.model;
  return {
    model,
    max_tokens: maxTokens,
    stream: true,
    ...(model === "@cf/google/gemma-4-26b-a4b-it" && direct
      ? {
          chat_template_kwargs: { enable_thinking: !fast && mode === "reasoning" },
        }
      : {}),
  };
}
