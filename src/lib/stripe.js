import Stripe from "stripe";

export const MAKEOVER = {
  id: "profile_makeover",
  name: "Poise Profile Makeover",
  amount: 999,
  currency: "usd",
  maxRuns: 5,
};

/** The offer stays hidden until both payments and order events are configured. */
export function makeoverEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

let client = null;
export function getStripe() {
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

/** Returns the paid makeover session, or null if the id is not a paid makeover. */
export async function getPaidMakeover(sessionId) {
  if (!makeoverEnabled() || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId || "")) return null;
  let session;
  try {
    session = await getStripe().checkout.sessions.retrieve(sessionId);
  } catch (error) {
    if (error?.code === "resource_missing") return null;
    throw error;
  }
  if (session.metadata?.product !== MAKEOVER.id || session.payment_status === "unpaid") return null;
  return session;
}

export function runsLeft(session) {
  return Math.max(0, MAKEOVER.maxRuns - (Number(session.metadata?.runs) || 0));
}
