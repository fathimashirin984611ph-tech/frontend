import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const TONE_PROMPTS: Record<string, string> = {
  professional:
    "Rewrite the following text in a professional, formal tone suitable for a business context. Be clear, precise, and confident. Return only the rewritten text.",
  casual:
    "Rewrite the following text in a friendly, casual, conversational tone. Keep it natural and relaxed. Return only the rewritten text.",
  social:
    "Rewrite the following text in an engaging, energetic tone suitable for social media. Make it punchy and shareable. Return only the rewritten text.",
  polite:
    "Rewrite the following text in a warm, courteous, and respectful tone. Be considerate and tactful. Return only the rewritten text.",
};

export type Tone = keyof typeof TONE_PROMPTS;

async function convertTone(text: string, tone: Tone): Promise<string> {
  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `${TONE_PROMPTS[tone]}\n\nText: ${text}`,
      },
    ],
  });

  const block = message.content[0];
  if (block.type !== "text") throw new Error("Unexpected response type");
  return block.text;
}

export async function POST(request: Request) {
  const { text, tones } = await request.json();

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return Response.json({ error: "Text is required" }, { status: 400 });
  }

  const validTones = Object.keys(TONE_PROMPTS);
  const requestedTones: Tone[] = (tones as string[]).filter((t) =>
    validTones.includes(t)
  );

  if (requestedTones.length === 0) {
    return Response.json({ error: "At least one valid tone is required" }, { status: 400 });
  }

  const results = await Promise.all(
    requestedTones.map(async (tone) => ({
      tone,
      text: await convertTone(text.trim(), tone),
    }))
  );

  return Response.json({ results });
}
