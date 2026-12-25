import { rxExtractionSchema, type RxExtraction } from "@meditrack/shared";
import { AI_MODEL, anthropic } from "./client";
import { RX_EXTRACT_SYSTEM } from "./prompts/rx-extract";

type SupportedImageType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model output");
  return JSON.parse(body.slice(start, end + 1));
}

/** AI touchpoint #3 — a photo of a prescription → structured, doctor-reviewable items. */
export async function aiExtractRx(imageBase64: string, mimeType: string): Promise<RxExtraction> {
  const mediaType: SupportedImageType = (
    ["image/jpeg", "image/png", "image/gif", "image/webp"] as const
  ).includes(mimeType as SupportedImageType)
    ? (mimeType as SupportedImageType)
    : "image/jpeg";

  const res = await anthropic.messages.create({
    model: AI_MODEL,
    max_tokens: 1500,
    system: RX_EXTRACT_SYSTEM,
    output_config: { effort: "medium" },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
          {
            type: "text",
            text:
              "Respond with ONLY a JSON object matching exactly:\n" +
              '{"items": [{"drug": string, "dose": string, "frequency": string, "durationDays": number | null, "confidence": number 0..1}], "diagnosisNotes": string, "unreadableSections": string[]}',
          },
        ],
      },
    ],
  });

  const textBlock = res.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("rx-extract: model returned no text");
  return rxExtractionSchema.parse(extractJson(textBlock.text));
}
