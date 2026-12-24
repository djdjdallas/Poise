import { NextResponse } from "next/server";
import { clean, generateJson, SAFETY_RULES } from "@/lib/ai";
import { getPaidMakeover, getStripe, runsLeft } from "@/lib/stripe";

export const maxDuration = 120;

const COACH = `You are Poise, a candid, kind dating profile coach who knows ethical non-monogamy (ENM), polyamory, kink-friendly dating and Feeld culture. The user paid for a full profile makeover. Be specific to them; generic advice is a failure.

- If they pasted a current bio, quote short phrases from it in "keep" and "change". If not, base both on the details they gave.
- The three bios must differ in structure and tone, not just wording. 200-500 characters each.
- Starters are messages THEY can send, with [brackets] where they add a detail from the match's profile.
- "boundaries" gives wording they can paste to state intentions or limits warmly.
- For couples, write as "we" and treat a potential date as a person, never as an accessory.
- Never promise matches, replies or results.

${SAFETY_RULES}`;

// Two parallel calls: one call for everything takes up to a minute or more.
const FEEDBACK_PROMPT = `${COACH}

Respond ONLY with JSON:
{"summary": "2-3 sentences of honest overall feedback",
 "keep": ["2-3 items"],
 "change": [{"issue": "what", "fix": "how"}],
 "boundaries": ["2-3 lines"]}
Give 3-4 items in "change".`;

const WRITING_PROMPT = `${COACH}

Respond ONLY with JSON:
{"bios": [{"label": "short name", "text": "the bio", "why": "one sentence"}],
 "starters": ["5 messages"]}
Give exactly 3 in "bios".`;

const strings = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === "string" && v) : []);

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let session;
  try {
    session = await getPaidMakeover(body?.sessionId);
  } catch (error) {
    console.error("Payment lookup failed:", error.message);
    return NextResponse.json({ error: "Couldn't confirm your payment. Please try again." }, { status: 502 });
  }
  if (!session) {
    return NextResponse.json({ error: "We couldn't find a completed payment." }, { status: 402 });
  }
  if (runsLeft(session) === 0) {
    return NextResponse.json({ error: "You've used every makeover in this purchase." }, { status: 403 });
  }

  const about = clean(body.about, 1500);
  const lookingFor = clean(body.lookingFor, 800);
  if (!about || !lookingFor) {
    return NextResponse.json(
      { error: "Tell us a little about yourself and what you're looking for." },
      { status: 400 }
    );
  }

  let makeover;
  try {
    const user = `<user_input>
App: ${clean(body.app, 40) || "Feeld"}
Profile for: ${body.who === "couple" ? "a couple, together" : "one person"}
Vibe: ${clean(body.vibe, 40) || "whatever fits them"}
Current bio: ${clean(body.currentBio, 2000) || "none yet"}
About them: ${about}
Looking for: ${lookingFor}
</user_input>`;
    const options = { user, maxTokens: 3000, timeoutMs: 100_000 };
    const [feedback, writing] = await Promise.all([
      generateJson({ system: FEEDBACK_PROMPT, ...options }),
      generateJson({ system: WRITING_PROMPT, ...options }),
    ]);

    if (feedback.refused || writing.refused) {
      return NextResponse.json(
        { error: "We can't work with that text. Reword it and try again. This didn't use up a makeover." },
        { status: 422 }
      );
    }

    const result = { ...feedback, ...writing };
    makeover = {
      summary: clean(result.summary, 1500),
      keep: strings(result.keep),
      change: (Array.isArray(result.change) ? result.change : []).filter(
        (c) => typeof c?.issue === "string" && typeof c?.fix === "string"
      ),
      bios: (Array.isArray(result.bios) ? result.bios : []).filter((b) => typeof b?.text === "string" && b.text),
      starters: strings(result.starters),
      boundaries: strings(result.boundaries),
    };
    // A paying customer gets the whole thing or a free retry, never a partial.
    if (!makeover.summary || !makeover.change.length || makeover.bios.length < 3 || !makeover.starters.length) {
      throw new Error("Makeover response was incomplete");
    }
  } catch (error) {
    console.error("Makeover failed:", error.message);
    return NextResponse.json(
      { error: "Something went wrong on our side. Try again. This didn't use up a makeover." },
      { status: 502 }
    );
  }

  const remaining = runsLeft(session) - 1;
  try {
    await getStripe().checkout.sessions.update(session.id, {
      metadata: { runs: String((Number(session.metadata?.runs) || 0) + 1) },
    });
  } catch (error) {
    // Never withhold a finished, paid result because the counter failed.
    console.error("Makeover counter update failed:", error.message);
  }
  return NextResponse.json({ ...makeover, remaining });
}
