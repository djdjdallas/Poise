import posthog from 'posthog-js'

// A Checkout session id unlocks a paid makeover, so keep it out of analytics.
const redact = (value) =>
  typeof value === 'string' ? value.replace(/session_id=[^&#\s"]+/g, 'session_id=redacted') : value;

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
  api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  capture_exceptions: true,
  debug: process.env.NODE_ENV === 'development',
  before_send: (event) => {
    if (!event) return event;
    for (const group of [event.properties, event.$set, event.$set_once]) {
      for (const key in group) group[key] = redact(group[key]);
    }
    return event;
  },
});
