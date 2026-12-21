import { NextResponse } from "next/server";
import { getStripe, MAKEOVER, makeoverEnabled } from "@/lib/stripe";
import { getPostHogClient } from "@/lib/posthog-server";

/**
 * Records purchases. Access itself is checked against Stripe each time a buyer
 * runs a makeover, so a delayed or missed event never locks out a buyer.
 */
export async function POST(request) {
  if (!makeoverEnabled()) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  let event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") || "",
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const paidEvents = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
  const session = event.data.object;
  if (
    paidEvents.includes(event.type) &&
    session.metadata?.product === MAKEOVER.id &&
    session.payment_status !== "unpaid" &&
    process.env.NEXT_PUBLIC_POSTHOG_KEY
  ) {
    const posthog = getPostHogClient();
    posthog.capture({
      distinctId: session.client_reference_id || event.id,
      event: "makeover_purchased",
      properties: {
        value: (session.amount_total || 0) / 100,
        currency: session.currency,
        placement: session.metadata.placement || null,
        stripe_event_id: event.id,
      },
    });
    await posthog.flush();
  }
  return NextResponse.json({ received: true });
}
