/**
 * US-056 -- Perplexity Sonar Pro HTTP Client
 *
 * Thin wrapper around the Perplexity chat/completions API using the
 * `sonar-pro` model.  Designed for legal research queries such as
 * clause enforceability checks.
 *
 * The API key is stored as a Firebase secret and injected at runtime
 * by any Cloud Function that declares it in its `secrets` array.
 */

import { defineSecret } from "firebase-functions/params";

// ── Secret ──────────────────────────────────────────────────────

export const PERPLEXITY_API_KEY: ReturnType<typeof defineSecret> = defineSecret("PERPLEXITY_API_KEY");

// ── Public types ────────────────────────────────────────────────

export interface PerplexityCitation {
  title: string;
  url: string;
}

export interface PerplexityResult {
  content: string;
  citations: PerplexityCitation[];
}

// ── Perplexity API response shapes (subset) ─────────────────────

interface PerplexityMessage {
  role: string;
  content: string;
}

interface PerplexityChoice {
  message: PerplexityMessage;
}

interface PerplexityResponse {
  choices: PerplexityChoice[];
  citations?: string[];
}

// ── Public API ──────────────────────────────────────────────────

/**
 * Query Perplexity Sonar Pro for a web-grounded AI response.
 *
 * @param prompt        - The user-facing question or research query.
 * @param systemPrompt  - Optional system instruction to steer the model.
 * @returns Parsed content and structured citations.
 */
export async function queryPerplexity(
  prompt: string,
  systemPrompt?: string,
): Promise<PerplexityResult> {
  const apiKey = PERPLEXITY_API_KEY.value();

  const messages: { role: string; content: string }[] = [];

  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }

  messages.push({ role: "user", content: prompt });

  const body = {
    model: "sonar-pro",
    messages,
    search_context_size: "high",
    return_citations: true,
  };

  const response = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "unknown error");
    throw new Error(
      `Perplexity API error (${response.status}): ${errorText}`,
    );
  }

  const data = (await response.json()) as PerplexityResponse;

  // Extract the assistant message content.
  const content = data.choices?.[0]?.message?.content ?? "";

  // Map the top-level citations array into structured objects.
  const citations: PerplexityCitation[] = (data.citations ?? []).map(
    (url) => ({
      title: extractDomain(url),
      url,
    }),
  );

  return { content, citations };
}

// ── Helpers ─────────────────────────────────────────────────────

/**
 * Extract a human-readable domain name from a URL to use as a
 * fallback citation title.
 */
function extractDomain(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
