import { NextResponse } from "next/server";
import { clean } from "@/lib/ai";
import { getStripe, MAKEOVER, makeoverEnabled } from "@/lib/stripe";

/**
 * Starts a one-time Stripe Checkout for the makeover.
 * Nothing the user typed about themselves is sent to Stripe.
 */
export async function POST(request) {
  if (!makeoverEnabled()) {
    return NextResponse.json({ error: "Checkout isn't available right now." }, { status: 503 });
  }

  const body = await request.json().catch(() => ({}));
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const path = clean(body?.returnPath, 200);
  const cancelPath = /^\/[a-z0-9/-]*$/.test(path) && !path.startsWith("//") ? path : "/tools/bio-generator";

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: MAKEOVER.currency,
            unit_amount: MAKEOVER.amount,
            product_data: {
              name: MAKEOVER.name,
              description: "Profile feedback, three rewritten bios and conversation starters.",
            },
          },
        },
      ],
      metadata: { product: MAKEOVER.id, placement: clean(body?.placement, 60) },
      // Anonymous analytics id, so a purchase joins the same PostHog funnel.
      ...(clean(body?.analyticsId, 200) && { client_reference_id: clean(body.analyticsId, 200) }),
      integration_identifier: "poise_makeover_qhvtzkwm",
      success_url: `${origin}/makeover?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${cancelPath}`,
    });
    return NextResponse.json({ id: session.id, url: session.url });
  } catch (error) {
    console.error("Checkout failed:", error.message);
    return NextResponse.json({ error: "Couldn't start checkout. Please try again." }, { status: 502 });
  }
}
