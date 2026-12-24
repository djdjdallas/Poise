"use client";

import { useState } from "react";

const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-900 placeholder-zinc-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-purple-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder-zinc-400";
const labelClass = "mb-2 block text-sm font-medium text-zinc-900 dark:text-zinc-100";

export function TextArea({ id, label, ...props }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea id={id} rows={3} className={inputClass} {...props} />
    </div>
  );
}

/** Radio group drawn as chips. */
export function Chips({ name, label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="cursor-pointer rounded-full border border-zinc-300 px-4 py-2 text-sm text-zinc-700 has-[:checked]:border-purple-600 has-[:checked]:bg-purple-600 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-purple-500 has-[:focus-visible]:ring-offset-2 dark:border-zinc-700 dark:text-zinc-300"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CopyButton({ text, onCopy }) {
  const [label, setLabel] = useState("Copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Copied");
      onCopy?.();
    } catch {
      setLabel("Select the text to copy");
    }
    setTimeout(() => setLabel("Copy"), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
    >
      {label}
    </button>
  );
}

export function ErrorMessage({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
      {children}
    </p>
  );
}

export function PrivacyNote() {
  return (
    <p className="text-xs text-zinc-600 dark:text-zinc-400">
      18+ only. What you type is sent to xAI to write your result. We don&apos;t save it on our
      servers. Leave out names, workplaces and contact details.
    </p>
  );
}

export const WHO = [
  { value: "solo", label: "Just me" },
  { value: "couple", label: "A couple" },
];

export const VIBES = ["Playful", "Confident", "Mysterious", "Romantic", "Laid-back"].map((v) => ({
  value: v,
  label: v,
}));

export async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

/**
 * Reads what is on screen, not React state. Text typed before the page finishes
 * hydrating on a slow phone never reaches state and would otherwise be lost.
 */
export const readForm = (event) => Object.fromEntries(new FormData(event.currentTarget));

// Draft lives in this tab only, so it survives the trip to Stripe and back.
const DRAFT_KEY = "poise_bio_draft";
const ORDER_KEY = "poise_makeover_session";

const read = (store, key) => {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
};
const write = (store, key, value) => {
  try {
    window[store].setItem(key, value);
  } catch {
    // Storage can be blocked. The tool still works without it.
  }
};

export const saveDraft = (draft) => write("sessionStorage", DRAFT_KEY, JSON.stringify(draft));
export const loadDraft = () => {
  try {
    return JSON.parse(read("sessionStorage", DRAFT_KEY)) || {};
  } catch {
    return {};
  }
};
export const saveOrder = (id) => write("localStorage", ORDER_KEY, id);
export const loadOrder = () => read("localStorage", ORDER_KEY);
