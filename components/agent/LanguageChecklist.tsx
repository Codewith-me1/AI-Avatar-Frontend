"use client";

/**
 * Checklist for `supported_languages`, shown under the Multilingual checkbox
 * in both the create wizard and agent settings.
 *
 * The agent's primary `language` is always allowed by the backend, so it is
 * shown ticked and locked rather than stored in the list.
 */

import { Info, Sparkles } from "lucide-react";
import { MULTILINGUAL_LANGUAGES, normalizeLanguages } from "@/lib/catalog";

export function LanguageChecklist({
  primary,
  value,
  onChange,
  disabled,
}: {
  /** The agent's configured language — always allowed. */
  primary: string;
  value: string[];
  onChange: (codes: string[]) => void;
  disabled?: boolean;
}) {
  const selected = new Set(value);
  const others = MULTILINGUAL_LANGUAGES.filter((l) => l.value !== primary);
  const allOn = others.every((l) => selected.has(l.value));

  const toggle = (code: string) => {
    const next = new Set(selected);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    onChange(normalizeLanguages([...next]));
  };

  return (
    <div className={disabled ? "opacity-50 pointer-events-none" : ""}>
      <div className="flex items-center justify-between gap-3! mb-2!">
        <p className="text-[13px] font-semibold text-[var(--ink)]">
          Languages the agent can switch to{" "}
          <span className="text-[var(--muted)] font-normal">
            ({value.filter((c) => c !== primary).length} selected)
          </span>
        </p>
        <button
          type="button"
          onClick={() =>
            onChange(allOn ? [] : others.map((l) => l.value))
          }
          className="text-[12.5px] font-semibold text-[var(--violet-700)] hover:text-[var(--violet-600)]"
        >
          {allOn ? "Clear all" : "Select all"}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2!">
        {MULTILINGUAL_LANGUAGES.map((l) => {
          const isPrimary = l.value === primary;
          const on = isPrimary || selected.has(l.value);
          return (
            <label
              key={l.value}
              title={
                isPrimary
                  ? "The agent's primary language is always allowed."
                  : l.autoDetect
                    ? "Detected automatically, or on request."
                    : "Switches when the visitor asks."
              }
              className={`flex items-center gap-2! rounded-lg border px-3! py-2! text-[12.5px] transition-colors ${
                isPrimary ? "cursor-not-allowed" : "cursor-pointer"
              } ${
                on
                  ? "border-[var(--violet)] bg-[var(--violet-050)] text-[var(--ink)]"
                  : "border-[var(--line)] bg-white text-[var(--slate)] hover:bg-[var(--sidebar-hover)]"
              }`}
            >
              <input
                type="checkbox"
                checked={on}
                disabled={isPrimary}
                onChange={() => toggle(l.value)}
                className="w-3.5! h-3.5! shrink-0 accent-[var(--ink)]"
              />
              <span className="truncate font-medium">{l.label}</span>
              {isPrimary ? (
                <span className="ml-auto text-[10px] font-semibold uppercase text-[var(--violet-700)]">
                  Primary
                </span>
              ) : l.autoDetect ? (
                <Sparkles
                  size={11}
                  className="ml-auto shrink-0 text-[var(--violet-700)]"
                  aria-label="Auto-detected"
                />
              ) : null}
            </label>
          );
        })}
      </div>

      <p className="flex items-start gap-2! text-[12px] text-[var(--slate)] bg-[var(--sidebar)] border border-[var(--line)] rounded-lg px-3! py-2.5! mt-3! leading-relaxed">
        <Info size={13} className="shrink-0 mt-0.5! text-[var(--muted)]" />
        <span>
          Languages marked{" "}
          <Sparkles size={11} className="inline text-[var(--violet-700)]" />{" "}
          are detected automatically when the visitor starts speaking them. The
          rest, including Hindi, Arabic, Chinese and Russian, switch when the
          visitor asks, since their script alone doesn&apos;t say which
          language it is. Leave everything unticked to keep the agent in its
          primary language only.
        </span>
      </p>
    </div>
  );
}
