"use client";

/**
 * "Live web search" checkbox for `enable_web_search`, shared by the create
 * wizard and agent settings.
 *
 * The backend saves `true` even when the agent is in strict knowledge mode,
 * but the knowledge lock wins and the tool is never registered — the API
 * doesn't say so. Warn here so a saved-but-inert toggle doesn't look broken.
 */

import { AlertCircle } from "lucide-react";
import { Checkbox } from "@/components/console/ui";

export function WebSearchOption({
  checked,
  onChange,
  strictKnowledge,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  /** knowledge_mode === "strict" (restrict_to_knowledge) */
  strictKnowledge: boolean;
}) {
  return (
    <div>
      <Checkbox
        checked={checked}
        onChange={onChange}
        title="Live web search"
        desc="Let the agent look up current information and news on the web during a conversation."
      />
      {checked && strictKnowledge && (
        <p className="flex items-start gap-2! text-[12.5px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5! py-2.5! mt-2!">
          <AlertCircle size={14} className="shrink-0 mt-0.5!" />
          <span>
            Web search stays off while the answering mode is{" "}
            <span className="font-semibold">Strict — answer only from knowledge</span>.
            Switch to Hybrid to use it.
          </span>
        </p>
      )}
    </div>
  );
}
