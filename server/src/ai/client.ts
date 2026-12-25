import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config";

/**
 * Single Anthropic client for the whole AI layer.
 *
 * Swapping to Amazon Bedrock later is confined to this file:
 *   import { AnthropicBedrockMantle } from "@anthropic-ai/bedrock-sdk";
 *   export const anthropic = new AnthropicBedrockMantle({ awsRegion: config.storage.s3Region });
 *   export const AI_MODEL = "anthropic." + config.ai.model;   // note the prefix
 */
export const anthropic = new Anthropic({ apiKey: config.ai.apiKey });

export const AI_MODEL = config.ai.model;

/** True when an API key is configured; callers fall back to non-AI paths otherwise. */
export const aiEnabled = config.ai.enabled;
