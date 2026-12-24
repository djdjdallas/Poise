"use client";

import { useState } from "react";
import posthog from "posthog-js";
import { Button } from "@/components/ui";
import {
  Chips, CopyButton, ErrorMessage, postJson, PrivacyNote, readForm, saveDraft, TextArea, VIBES, WHO,
} from "./fields";

function MakeoverOffer({ placement, draft }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    posthog.capture("makeover_checkout_started", { placement });
    try {
      saveDraft(draft);
      const { url } = await postJson("/api/checkout", {
        placement,
        returnPath: window.location.pathname,
        analyticsId: posthog.get_distinct_id?.(),
      });
      window.location.assign(url);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-purple-200 bg-purple-50 p-5 dark:border-purple-900/50 dark:bg-purple-950/30">
      <div>
        <h4 className="text-lg font-semibold text-zinc-900 dark:text-white">
          Want the whole profile done?
        </h4>
        <p className="mt-1 text-base text-zinc-700 dark:text-zinc-300">
          The Profile Makeover reviews your current bio, tells you what to keep and change, and gives
          you:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-zinc-700 dark:text-zinc-300">
          <li>Three full bios in different styles</li>
          <li>Five conversation starters</li>
          <li>Wording for your boundaries and intentions</li>
          <li>Five runs, so you can adjust and try again</li>
        </ul>
      </div>
      <Button type="button" onClick={start} disabled={busy} className="w-full sm:w-auto">
        {busy ? "Opening checkout..." : "Get my makeover for $9.99"}
      </Button>
      <p className="text-xs text-zinc-600 dark:text-zinc-400">
        One-time payment through Stripe. No subscription, no account.
      </p>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}

/**
 * Free bio generator, embedded in articles and on /tools/bio-generator.
 * @param {string} props.placement - Where it appears, for analytics
 */
export default function BioBuilder({
  placement = "unknown",
  title = "Stuck on yours? Get a bio written for you",
  app = "Feeld",
}) {
  const [form, setForm] = useState({ who: "solo", vibe: "", about: "", lookingFor: "" });
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const set = (key, value) => {
    if (!started) {
      setStarted(true);
      posthog.capture("bio_builder_started", { placement });
    }
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const values = { ...form, ...readForm(event) };
    setForm(values);
    setLoading(true);
    setError(null);
    // Choices only. Never send what someone typed about themselves to analytics.
    const props = { placement, app, who: values.who, vibe: values.vibe || "ai_decided" };
    posthog.capture("bio_generation_submitted", props);
    try {
      const data = await postJson("/api/generate-bio", { ...values, app });
      setResult(data);
      posthog.capture("bio_generation_completed", props);
      if (data.makeoverAvailable) posthog.capture("makeover_offer_viewed", { placement });
    } catch (err) {
      setError(err.message);
      posthog.capture("bio_generation_failed", { ...props, status: err.status || 0 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Bio generator"
      className="ph-no-capture not-prose my-8 rounded-2xl border-2 border-purple-200 bg-white p-5 dark:border-purple-900/50 dark:bg-zinc-900 sm:p-6"
    >
      <h3 className="text-xl font-semibold text-zinc-900 dark:text-white">{title}</h3>
      <p className="mt-1 text-base text-zinc-600 dark:text-zinc-400">
        Free. No account and no app download.
      </p>
      <form onSubmit={submit} className="mt-5 space-y-5">
        <Chips name="who" label="Who is the profile for?" options={WHO} value={form.who} onChange={(v) => set("who", v)} />
        <TextArea
          id={`${placement}-about`}
          label="A few real details about you"
          placeholder="Nurse, terrible at chess, weekend climber, poly for two years..."
          required
          maxLength={1000}
          name="about"
          value={form.about}
          onChange={(e) => set("about", e.target.value)}
        />
        <TextArea
          id={`${placement}-looking`}
          label="What are you looking for?"
          placeholder="Something casual but consistent, with good conversation..."
          required
          rows={2}
          maxLength={500}
          name="lookingFor"
          value={form.lookingFor}
          onChange={(e) => set("lookingFor", e.target.value)}
        />
        <Chips name="vibe" label="Vibe (optional)" options={VIBES} value={form.vibe} onChange={(v) => set("vibe", v)} />
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? "Writing your bio, about 10 seconds..." : result ? "Write another" : "Write my free bio"}
        </Button>
        <ErrorMessage>{error}</ErrorMessage>
        <PrivacyNote />
      </form>

      <div aria-live="polite">
        {result && (
          <div className="mt-6 space-y-5 border-t border-zinc-200 pt-6 dark:border-zinc-800">
            <div>
              <h4 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-white">Your bio</h4>
              <p className="whitespace-pre-wrap text-lg leading-relaxed text-zinc-900 dark:text-zinc-100">
                {result.bio}
              </p>
              {result.why && <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{result.why}</p>}
              {result.missing && (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <strong>To make it stronger:</strong> {result.missing}
                </p>
              )}
              <div className="mt-4">
                <CopyButton text={result.bio} onCopy={() => posthog.capture("bio_copied", { placement })} />
              </div>
            </div>
            {result.makeoverAvailable && <MakeoverOffer placement={placement} draft={{ ...form, app }} />}
          </div>
        )}
      </div>
    </section>
  );
}
