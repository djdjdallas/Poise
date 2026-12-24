import { NextResponse } from "next/server";
import { clean, generateJson, SAFETY_RULES } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { makeoverEnabled } from "@/lib/stripe";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are Poise, a dating profile coach who knows ethical non-monogamy (ENM), polyamory, kink-friendly dating and Feeld culture.

Write ONE dating bio that sounds like the person, not like a template.
- Specific beats generic: use their own details.
- Be upfront about relationship structure without sounding clinical.
- Say what they want without demands, negativity or a list of what they don't want.
- For couples, write as "we" and treat a potential date as a person, never as an accessory.
- End with something easy to reply to.
- Up to 400 characters. When they give little to work with, write a short bio with one or two [bracketed prompts] instead of padding it.
- Address the user as "you" in "why" and "missing".
- No hashtags, no emoji unless their text uses them.

${SAFETY_RULES}

Respond ONLY with JSON:
{"bio": "the bio", "why": "one sentence on why it works", "missing": "one sentence naming the most useful detail they could add"}`;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const about = clean(body?.about, 1000);
  const lookingFor = clean(body?.lookingFor, 500);
  if (!about || !lookingFor) {
    return NextResponse.json(
      { error: "Tell us a little about yourself and what you're looking for." },
      { status: 400 }
    );
  }
  if (!rateLimit(request, "bio")) {
    return NextResponse.json(
      { error: "You've reached today's free limit. Come back tomorrow." },
      { status: 429 }
    );
  }

  try {
    const result = await generateJson({
      system: SYSTEM_PROMPT,
      user: `<user_input>
App: ${clean(body.app, 40) || "Feeld"}
Profile for: ${body.who === "couple" ? "a couple, together" : "one person"}
Vibe: ${clean(body.vibe, 40) || "whatever fits them"}
About them: ${about}
Looking for: ${lookingFor}
</user_input>`,
      maxTokens: 500,
    });

    if (result.refused) {
      return NextResponse.json(
        { error: "We can't write a bio from that. Try rewording it." },
        { status: 422 }
      );
    }
    if (typeof result.bio !== "string" || !result.bio) throw new Error("Bio missing from AI response");

    return NextResponse.json({
      bio: result.bio,
      why: clean(result.why, 400),
      missing: clean(result.missing, 400),
      makeoverAvailable: makeoverEnabled(),
    });
  } catch (error) {
    console.error("Bio generation failed:", error.message);
    return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 502 });
  }
}
