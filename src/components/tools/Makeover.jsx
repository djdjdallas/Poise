"use client";

import { useEffect, useState } from "react";
import posthog from "posthog-js";
import { Button } from "@/components/ui";
import {
  Chips, CopyButton, ErrorMessage, loadDraft, loadOrder, postJson, PrivacyNote, readForm, saveDraft, saveOrder,
  TextArea, VIBES, WHO,
} from "./fields";

const heading = "mb-3 text-xl font-semibold text-zinc-900 dark:text-white";
const text = "text-base leading-relaxed text-zinc-700 dark:text-zinc-300";

function CopyList({ title, items, kind }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className={heading}>{title}</h2>
      <ul className="space-y-4">
        {items.map((item, index) => (
          <li key={index} className="flex flex-wrap items-start justify-between gap-3">
            <p className={`${text} min-w-0 flex-1 basis-64`}>{item}</p>
            <CopyButton text={item} onCopy={() => posthog.capture("makeover_copied", { kind })} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Makeover({ initialSessionId }) {
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({
    who: "solo", vibe: "", about: "", lookingFor: "", currentBio: "", app: "Feeld",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    // Browser storage is only readable after hydration.
    const id = initialSessionId || loadOrder();
    if (initialSessionId) {
      saveOrder(initialSessionId);
      window.history.replaceState(null, "", "/makeover");
    }
    setSessionId(id);
    setForm((prev) => ({ ...prev, ...loadDraft() }));
    setReady(true);
  }, [initialSessionId]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const values = { ...form, ...readForm(event) };
    setForm(values);
    setLoading(true);
    setError(null);
    saveDraft(values);
    try {
      const data = await postJson("/api/makeover", { ...values, sessionId });
      setResult(data);
      posthog.capture("makeover_completed", { remaining: data.remaining });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err.message);
      posthog.capture("makeover_failed", { status: err.status || 0 });
    } finally {
      setLoading(false);
    }
  };

  if (!ready) return <p className={text}>Loading your makeover...</p>;

  if (!sessionId) {
    return (
      <div className="space-y-4">
        <p className={text}>
          We couldn&apos;t find a makeover purchase in this browser. If you paid on another device, open
          this page there. Otherwise email{" "}
          <a className="underline" href="mailto:support@trypoise.app">support@trypoise.app</a> with your
          Stripe receipt.
        </p>
        <Button href="/tools/bio-generator">Try the free bio generator</Button>
      </div>
    );
  }

  return (
    <div className="ph-no-capture space-y-10">
      {result && (
        <div className="space-y-10" aria-live="polite">
          <section>
            <h2 className={heading}>The honest read</h2>
            <p className={text}>{result.summary}</p>
          </section>
          {result.keep.length > 0 && (
            <section>
              <h2 className={heading}>Keep</h2>
              <ul className={`${text} list-disc space-y-2 pl-5`}>
                {result.keep.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </section>
          )}
          <section>
            <h2 className={heading}>Change</h2>
            <ul className={`${text} space-y-3`}>
              {result.change.map((item, i) => (
                <li key={i}>
                  <strong className="text-zinc-900 dark:text-white">{item.issue}</strong>
                  <br />
                  {item.fix}
                </li>
              ))}
            </ul>
          </section>
          {form.currentBio && (
            <section>
              <h2 className={heading}>Your bio before</h2>
              <p className={`${text} whitespace-pre-wrap`}>{form.currentBio}</p>
            </section>
          )}
          <section>
            <h2 className={heading}>Your new bios</h2>
            <div className="space-y-5">
              {result.bios.map((bio, i) => (
                <div key={i} className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
                  <h3 className="mb-2 font-semibold text-zinc-900 dark:text-white">{bio.label}</h3>
                  <p className="whitespace-pre-wrap text-lg leading-relaxed text-zinc-900 dark:text-zinc-100">{bio.text}</p>
                  {bio.why && <p className="my-3 text-sm text-zinc-600 dark:text-zinc-400">{bio.why}</p>}
                  <CopyButton text={bio.text} onCopy={() => posthog.capture("makeover_copied", { kind: "bio" })} />
                </div>
              ))}
            </div>
          </section>
          <CopyList title="Conversation starters" items={result.starters} kind="starter" />
          <CopyList title="Boundaries and intentions" items={result.boundaries} kind="boundary" />
          <p className={text}>
            Copy what you want to keep. We don&apos;t store your results, so they&apos;re gone when you
            close this page. Runs left: {result.remaining}.
          </p>
        </div>
      )}

      {(!result || result.remaining > 0) && (
        <form onSubmit={submit} className="space-y-5">
          <h2 className={heading}>{result ? "Adjust and run it again" : "Tell us what to work with"}</h2>
          <TextArea id="mk-bio" label="Your current bio (leave blank if you're starting fresh)" rows={5} maxLength={2000} name="currentBio" value={form.currentBio} onChange={(e) => set("currentBio", e.target.value)} />
          <Chips name="who" label="Who is the profile for?" options={WHO} value={form.who} onChange={(v) => set("who", v)} />
          <TextArea id="mk-about" label="A few real details about you" required rows={4} maxLength={1500} name="about" value={form.about} onChange={(e) => set("about", e.target.value)} />
          <TextArea id="mk-looking" label="What are you looking for, and any boundaries to mention?" required maxLength={800} name="lookingFor" value={form.lookingFor} onChange={(e) => set("lookingFor", e.target.value)} />
          <Chips name="vibe" label="Vibe (optional)" options={VIBES} value={form.vibe} onChange={(v) => set("vibe", v)} />
          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            {loading ? "Working on it, up to a minute..." : "Make over my profile"}
          </Button>
          <ErrorMessage>{error}</ErrorMessage>
          <PrivacyNote />
        </form>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Problem with your purchase? Email{" "}
        <a className="underline" href="mailto:support@trypoise.app">support@trypoise.app</a>.
      </p>
    </div>
  );
}
