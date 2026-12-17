/**
 * Typed data-access for hosted sessions ("interview links").
 * Shapes mirror backend/api/routes/interviews.py exactly.
 *
 *   owner   /api/interviews...               (authenticated)
 *   guest   /api/interviews/public/{token}   (no auth — the token IS the key)
 */
import { apiClient } from "./client";

export const RECOMMENDATIONS = [
  "strong_yes",
  "yes",
  "maybe",
  "no",
  "insufficient_evidence",
] as const;
export type Recommendation = (typeof RECOMMENDATIONS)[number];

export const LINK_STATUSES = ["active", "used", "expired", "revoked"] as const;
export type LinkStatus = (typeof LINK_STATUSES)[number];

export interface Criterion {
  key: string;
  label: string;
  description?: string | null;
}

export interface InterviewLink {
  id: string;
  agent_id: string;
  agent_name?: string | null;
  token: string;
  /** Path on THIS app, not a full URL — see shareUrl(). */
  share_path: string;
  title: string;
  brief: string;
  guest_name?: string | null;
  guest_email?: string | null;
  scorecard: Criterion[];
  expires_at?: string | null;
  max_uses: number;
  used_count: number;
  is_active: boolean;
  status: LinkStatus;
  created_at?: string | null;
  /** Present on list responses only. */
  result_count?: number;
}

export interface InterviewScore {
  rating: number | null;
  evidence: string;
}

export interface InterviewResult {
  id: string;
  link_id: string;
  conversation_session_id?: string | null;
  guest_name?: string | null;
  scores: Record<string, InterviewScore>;
  summary?: string | null;
  recommendation?: Recommendation | null;
  /** ok = fully scored, partial = some criteria had no evidence, failed = not scored. */
  status: "ok" | "partial" | "failed";
  created_at?: string | null;
}

export interface LinkDetail extends InterviewLink {
  results: InterviewResult[];
}

export interface CreateLinkInput {
  agent_id: string;
  title: string;
  brief: string;
  guest_name?: string | null;
  guest_email?: string | null;
  scorecard?: Criterion[];
  expires_in_hours?: number | null;
  max_uses?: number;
}

export type UpdateLinkInput = Partial<
  Omit<CreateLinkInput, "agent_id">
> & {
  is_active?: boolean;
  /** Give the guest another go on the same link after a failed call. */
  reset_uses?: boolean;
};

// ── Owner ───────────────────────────────────────────────────────────────────

export const createInterviewLink = (input: CreateLinkInput) =>
  apiClient.post<InterviewLink>("/api/interviews", input);

export const listInterviewLinks = (agentId?: string) =>
  apiClient.get<{ links: InterviewLink[] }>(
    agentId ? `/api/interviews?agent_id=${encodeURIComponent(agentId)}` : "/api/interviews",
  );

export const getInterviewLink = (linkId: string) =>
  apiClient.get<LinkDetail>(`/api/interviews/${linkId}`);

export const getInterviewResults = (linkId: string) =>
  apiClient.get<{ results: InterviewResult[] }>(`/api/interviews/${linkId}/results`);

export const updateInterviewLink = (linkId: string, patch: UpdateLinkInput) =>
  apiClient.patch<InterviewLink>(`/api/interviews/${linkId}`, patch);

export const deleteInterviewLink = (linkId: string) =>
  apiClient.delete(`/api/interviews/${linkId}`);

/** The full URL to send to a guest. */
export function shareUrl(link: Pick<InterviewLink, "share_path">): string {
  if (typeof window === "undefined") return link.share_path;
  return `${window.location.origin}${link.share_path}`;
}

// ── Guest (public) ──────────────────────────────────────────────────────────

export interface PublicLink {
  title: string;
  guest_name?: string | null;
  agent_name: string;
  avatar_id?: string | null;
  musetalk_avatar_id: string;
  language?: string | null;
  enable_camera: boolean;
  /** Advisory — start() is what actually decides. */
  can_start: boolean;
  expires_at?: string | null;
}

export interface StartedSession {
  token: string;
  room: string;
  identity: string;
  livekit_url: string;
  title: string;
  guest_name: string;
  /**
   * Hold this for the length of the call and send it back on a retry. It is
   * what lets a reconnect rejoin the same room without spending the link's
   * one use — and what stops anyone the link was forwarded to from doing so.
   */
  resume_key: string;
  resumed: boolean;
}

export const getPublicInterview = (token: string) =>
  apiClient.get<PublicLink>(`/api/interviews/public/${encodeURIComponent(token)}`);

export const startInterview = (
  token: string,
  body: { guest_name?: string; resume_key?: string } = {},
) =>
  apiClient.post<StartedSession>(
    `/api/interviews/public/${encodeURIComponent(token)}/start`,
    body,
  );
