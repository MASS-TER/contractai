import {
  VertexAI,
  GenerativeModel,
  Content,
  Part,
  GenerateContentResult,
  ResponseSchema,
  SchemaType,
} from "@google-cloud/vertexai";

/** Token usage metadata returned alongside every generation. */
export interface GeminiUsage {
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
}

/** Unified result returned by both Pro and Flash generation methods. */
export interface GeminiResult {
  text: string;
  usage: GeminiUsage;
}

/** Options shared by both Pro and Flash generation methods. */
export interface GenerateOptions {
  /** Optional JSON Schema for structured (JSON) output. */
  jsonSchema?: ResponseSchema;
  /** Optional cached-content resource name for context caching. */
  cachedContent?: string;
}

/**
 * Thin wrapper around the Vertex AI Gemini SDK.
 *
 * Provides two convenience methods -- one for the high-capability
 * `gemini-2.5-pro` model and one for the low-latency `gemini-2.5-flash`
 * model -- with built-in support for JSON-Schema-constrained output and
 * context caching.
 */
export class GeminiClient {
  private readonly vertexAI: VertexAI;

  constructor() {
    const project = process.env.GCLOUD_PROJECT ?? "pactly-clm";
    const location = process.env.VERTEX_LOCATION ?? "us-central1";

    this.vertexAI = new VertexAI({ project, location });
  }

  // ── Public API ───────────────────────────────────────────────────

  /**
   * Generate content using **gemini-2.5-pro**.
   * Best suited for deep contract analysis where quality matters most.
   */
  async generateWithPro(
    prompt: string,
    systemInstruction: string,
    options?: GenerateOptions,
  ): Promise<GeminiResult> {
    return this.generate("gemini-2.5-pro", prompt, systemInstruction, options);
  }

  /**
   * Generate content using **gemini-2.5-flash**.
   * Best suited for fast, low-latency tasks such as clause tagging.
   */
  async generateWithFlash(
    prompt: string,
    systemInstruction: string,
    options?: GenerateOptions,
  ): Promise<GeminiResult> {
    return this.generate(
      "gemini-2.5-flash",
      prompt,
      systemInstruction,
      options,
    );
  }

  // ── Private helpers ──────────────────────────────────────────────

  private async generate(
    modelName: string,
    prompt: string,
    systemInstruction: string,
    options?: GenerateOptions,
  ): Promise<GeminiResult> {
    const model: GenerativeModel = this.vertexAI.getGenerativeModel({
      model: modelName,
      generationConfig: this.buildGenerationConfig(options),
      systemInstruction,
    });

    const contents: Content[] = [
      { role: "user", parts: [{ text: prompt }] as Part[] },
    ];

    const result: GenerateContentResult = await model.generateContent({
      contents,
      ...(options?.cachedContent
        ? { cachedContent: options.cachedContent }
        : {}),
    });

    const response = result.response;

    // Extract text from the first candidate.
    const text =
      response.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";

    // Extract token usage metadata.
    const usage: GeminiUsage = {
      inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
      cachedTokens: response.usageMetadata?.cachedContentTokenCount ?? 0,
    };

    return { text, usage };
  }

  /**
   * Build a GenerationConfig, optionally enabling JSON-Schema-constrained
   * output when a schema is provided.
   */
  private buildGenerationConfig(options?: GenerateOptions) {
    if (options?.jsonSchema) {
      return {
        responseMimeType: "application/json" as const,
        responseSchema: options.jsonSchema,
      };
    }
    return {};
  }
}
