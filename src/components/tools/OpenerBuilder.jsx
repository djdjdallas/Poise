"use client";

import { useState } from "react";
import posthog from "posthog-js";
import { Button } from "@/components/ui";
import { Chips, CopyButton, ErrorMessage, postJson, PrivacyNote, readForm, TextArea } from "./fields";

const STYLES = ["Playful", "Curious", "Direct", "Warm"].map((v) => ({ value: v, label: v }));

/** Free opener generator, embedded in articles and on /tools/opener-generator. */
export default function OpenerBuilder({
  placement = "unknown",
  title = "Matched with someone? Get an opener for their profile",
}) {
  const [form, setForm] = useState({ profileInfo: "", attention: "", style: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openers, setOpeners] = useState(null);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const values = { ...form, ...readForm(event) };
    setForm(values);
    setLoading(true);
    setError(null);
    const props = { placement, style: values.style || "ai_decided" };
    posthog.capture("opener_generation_submitted", props);
    try {
      const data = await postJson("/api/generate-opener", values);
      setOpeners(data.openers);
      posthog.capture("opener_generation_completed", { ...props, results_count: data.openers.length });
    } catch (err) {
      setError(err.message);
      posthog.capture("opener_generation_failed", { ...props, status: err.status || 0 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Opener generator"
      className="ph-no-capture not-prose my-8 rounded-2xl border-2 border-purple-200 bg-white p-5 dark:border-purple-900/50 dark:bg-zinc-900 sm:p-6"
    >
      <h3 className="text-xl font-semibold text-zinc-900 dark:text-white">{title}</h3>
      <p className="mt-1 text-base text-zinc-600 dark:text-zinc-400">
        Free. No account and no app download.
      </p>
      <form onSubmit={submit} className="mt-5 space-y-5">
        <TextArea
          id={`${placement}-profile`}
          label="What does their profile say?"
          placeholder="Sum it up in your own words: into ceramics, solo poly, asks for book recommendations..."
          required
          maxLength={2000}
          name="profileInfo"
          value={form.profileInfo}
          onChange={(e) => set("profileInfo", e.target.value)}
        />
        <TextArea
          id={`${placement}-attention`}
          label="What caught your attention? (optional)"
          rows={2}
          maxLength={500}
          name="attention"
          value={form.attention}
          onChange={(e) => set("attention", e.target.value)}
        />
        <Chips name="style" label="Your style (optional)" options={STYLES} value={form.style} onChange={(v) => set("style", v)} />
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? "Writing openers, about 10 seconds..." : openers ? "Write three more" : "Write my free openers"}
        </Button>
        <ErrorMessage>{error}</ErrorMessage>
        <PrivacyNote />
      </form>
      <div aria-live="polite">
        {openers && (
          <ul className="mt-6 space-y-5 border-t border-zinc-200 pt-6 dark:border-zinc-800">
            {openers.map((opener, index) => (
              <li key={index}>
                <p className="text-lg leading-relaxed text-zinc-900 dark:text-zinc-100">{opener.text}</p>
                {opener.why && <p className="mb-3 mt-2 text-sm text-zinc-600 dark:text-zinc-400">{opener.why}</p>}
                <CopyButton
                  text={opener.text}
                  onCopy={() => posthog.capture("opener_copied", { placement, opener_index: index })}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
