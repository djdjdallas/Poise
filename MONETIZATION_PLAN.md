# Poise monetization plan

Written 2026-12-21. Site numbers are raw PostHog events for the previous 90 days unless noted.

## What the data says

| Fact | Number |
|---|---|
| Pageviews / people | 12,496 / 10,003 |
| Views of `feeld-bio-examples` | 3,023 |
| Affiliate clicks, all partners | 5 |
| Article app-download clicks | 62 |
| Bio generator submissions | 30, from 11 people |
| Bio generator results delivered, ever | 0 |

The site already had a free bio generator. It never worked in production:

1. `XAI_API_KEY` was set on the duplicate Vercel project `poise-oalp`, not on `poise`, which serves trypoise.app.
2. The code asked for `grok-2-latest`, which xAI no longer serves.
3. Every page without its own canonical URL, including both tools and all guide hubs, told Google it was a copy of the homepage.

So demand for the tool has not been tested yet.

## Verdict on each idea

| Idea | Verdict | Why |
|---|---|---|
| AI bio generator with paid upgrade | **Do now** | Matches the top page's intent, and most of the code existed |
| Paid profile audit | **Folded into the upgrade** | Same buyer and same AI call. One offer gives a cleaner test than four price points |
| Numeric profile score | Skip | Scores like 68/100 would be invented precision |
| Opener generator | **Do now, free** | Already existed and fits the third-largest page |
| Digital guides | Later | Second offer to test if the makeover gets checkouts but few purchases |
| Privacy toolkit | Later | Second-largest page, but no sign yet that those visitors pay |
| Sponsorships | Later | Five affiliate clicks in 90 days is a weak pitch |
| Display ads, reviving the app | No | Little revenue at this traffic; high effort |

## What to watch

Funnel in PostHog, split by `placement`:

`$pageview` > `bio_builder_started` > `bio_generation_completed` > `makeover_offer_viewed` > `makeover_checkout_started` > `makeover_purchased`

`bio_generation_failed` and `makeover_failed` should stay near zero. Alert on them: the last outage went unnoticed for months.

| After about 1,000 views of the bio article | Next step |
|---|---|
| Under 5% start the tool | Move it or rewrite the heading |
| Many results, no checkouts | Change the offer; try a guide |
| Checkouts, no purchases | Test price and trust copy |
| 5 or more purchases | Add it to more Feeld profile articles |
| Two different offers, no purchases | Stop |

## Setup needed in the `poise` Vercel project

| Variable | Value |
|---|---|
| `XAI_API_KEY` | The key now in `poise-oalp` |
| `XAI_MODEL` | Leave unset. The default is `grok-4.7`: faster models invented facts about users in testing, including health claims |
| `STRIPE_SECRET_KEY` | Restricted key with Checkout Sessions: write |
| `STRIPE_WEBHOOK_SECRET` | From a webhook to `/api/stripe-webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded` |

The free tools need only the first. The paid offer stays hidden until both Stripe values are set.

Before going live with payments:

- Ask Stripe to confirm the use case. Its list restricts online dating services and prohibits adult content. A non-explicit bio writer reads as neither, but that is our reading, not Stripe's.
- Set a monthly spend cap on the xAI account. The in-app rate limit is per server instance and only slows casual abuse.
- Check whether sales tax applies. Checkout does not collect it.
