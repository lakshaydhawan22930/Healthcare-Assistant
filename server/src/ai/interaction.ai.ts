import { interactionExplanationSchema, type InteractionExplanation } from "@meditrack/shared";
import type { InteractionFinding } from "../services/interaction.service";
import { AI_MODEL, anthropic } from "./client";
import { INTERACTION_SYSTEM } from "./prompts/interaction";

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model output");
  return JSON.parse(body.slice(start, end + 1));
}

/** AI touchpoint #4 — explain an already-detected interaction/allergy finding in plain bilingual language. */
export async function aiExplainInteractions(
  findings: InteractionFinding[]
): Promise<InteractionExplanation> {
  const res = await anthropic.messages.create({
    model: AI_MODEL,
    max_tokens: 800,
    system: INTERACTION_SYSTEM,
    output_config: { effort: "low" },
    messages: [
      {
        role: "user",
        content:
          `Findings (already determined by a rule check — explain, don't re-evaluate):\n` +
          JSON.stringify(findings, null, 2) +
          `\n\nRespond with ONLY a JSON object matching exactly:\n` +
          `{"summaryEn": string, "summaryHi": string, "advice": string}`,
      },
    ],
  });

  const textBlock = res.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("interaction: model returned no text");
  return interactionExplanationSchema.parse(extractJson(textBlock.text));
}

/** No-LLM fallback — still names the drugs and reasons directly from the findings. */
export function deterministicExplanation(findings: InteractionFinding[]): InteractionExplanation {
  const summaryEn = findings
    .map((f) => `${f.drug} may interact with ${f.against} — ${f.reason}`)
    .join(" ");
  return {
    summaryEn,
    summaryHi:
      "यह नई दवा मरीज़ की मौजूदा दवाओं या दर्ज एलर्जी से टकरा सकती है। आगे बढ़ने से पहले कृपया इसकी समीक्षा करें।",
    advice: "Review before dispensing — consider an alternative drug or additional monitoring.",
  };
}
