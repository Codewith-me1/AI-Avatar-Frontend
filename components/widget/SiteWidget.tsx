"use client";

/**
 * The avatarx agent embedded on avatarx.net itself — the same widget customers
 * paste onto their own sites, pointed at our demo agent.
 *
 * Rendered last in the landing page tree and injected into <body>, so it lands
 * where the hand-written snippet would: immediately before </body>.
 */

import { useEffect } from "react";
import { mountWidget } from "@/lib/widget-embed";

// Exactly the published embed snippet:
//   window.VoiceAgentConfig = { agentId, apiUrl: "https://avatarx.net" };
//   <script src="https://avatarx.net/components/widget/widget.js" async>
const API_URL = "https://avatarx.net";
const WIDGET_URL = `${API_URL}/components/widget/widget.js`;

export function SiteWidget({ agentId }: { agentId: string }) {
  useEffect(() => {
    if (!agentId) return;
    return mountWidget(
      { agentId, apiUrl: API_URL },
      "va-site-widget",
      undefined,
      WIDGET_URL,
    );
  }, [agentId]);

  return null;
}
