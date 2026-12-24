import { NextResponse } from "next/server";
import { clean, generateJson, SAFETY_RULES } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are Poise, a conversation coach who knows ethical non-monogamy (ENM), polyamory, kink-friendly dating and Feeld culture.

Write 3 first messages, each taking a different approach.
- Reference something specific from the profile.
- Ask one real question that is easy to answer and not yes/no.
- 1-3 sentences. No physical compliments, no sexual comments, no pressure.
- If the profile is a couple, address both people.
- Sound like a person typing, not a pickup line.

${SAFETY_RULES}

Respond ONLY with JSON:
{"openers": [{"text": "the message", "approach": "one or two words", "why": "one short sentence"}]}`;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const profileInfo = clean(body?.profileInfo, 2000);
  if (!profileInfo) {
    return NextResponse.json({ error: "Describe their profile first." }, { status: 400 });
  }
  if (!rateLimit(request, "opener")) {
    return NextResponse.json(
      { error: "You've reached today's free limit. Come back tomorrow." },
      { status: 429 }
    );
  }

  try {
    const result = await generateJson({
      system: SYSTEM_PROMPT,
      user: `<user_input>
Their profile: ${profileInfo}
What caught my attention: ${clean(body.attention, 500) || "not specified"}
My style: ${clean(body.style, 40) || "genuine and curious"}
</user_input>`,
      maxTokens: 700,
    });

    if (result.refused) {
      return NextResponse.json(
        { error: "We can't write openers from that. Try rewording it." },
        { status: 422 }
      );
    }
    const openers = Array.isArray(result.openers)
      ? result.openers.filter((o) => typeof o?.text === "string" && o.text).slice(0, 3)
      : [];
    if (!openers.length) throw new Error("Openers missing from AI response");
    return NextResponse.json({ openers });
  } catch (error) {
    console.error("Opener generation failed:", error.message);
    return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 502 });
  }
}
