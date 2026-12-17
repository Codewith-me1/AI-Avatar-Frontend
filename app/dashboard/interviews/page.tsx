"use client";

/**
 * Hosted sessions — the owner's side of a shareable interview link.
 *
 * Create a link, send it to one person, read the scorecard afterwards.
 * The brief is the whole feature: it is what the avatar actually does on the
 * call, so the form treats it as the required field it is.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ClipboardList,
  Copy,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  createInterviewLink,
  deleteInterviewLink,
  getInterviewLink,
  listInterviewLinks,
  shareUrl,
  updateInterviewLink,
  type Criterion,
  type InterviewLink,
  type InterviewResult,
  type LinkDetail,
} from "@/lib/api/interviews";
import { listAgents } from "@/lib/api/agents";
import { useToast } from "@/components/widget/Toast";
import {
  GhostButton,
  Label,
  Modal,
  PrimaryButton,
  SectionHead,
  Spinner,
} from "@/components/console/ui";
import type { Agent } from "@/types";

const STATUS_STYLE: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  used: "bg-slate-100 text-slate-600 ring-slate-200",
  expired: "bg-amber-50 text-amber-700 ring-amber-200",
  revoked: "bg-red-50 text-red-700 ring-red-200",
};

const REC_LABEL: Record<string, string> = {
  strong_yes: "Strong yes",
  yes: "Yes",
  maybe: "Maybe",
  no: "No",
  insufficient_evidence: "Not enough evidence",
};

const REC_STYLE: Record<string, string> = {
  strong_yes: "bg-emerald-600 text-white",
  yes: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  maybe: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  no: "bg-red-50 text-red-700 ring-1 ring-red-200",
  insufficient_evidence: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

export default function InterviewsPage() {
  const { showToast } = useToast();
  const [links, setLinks] = useState<InterviewLink[] | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { links } = await listInterviewLinks();
    setLinks(links);
  }, []);

  useEffect(() => {
    listAgents().then(setAgents).catch(() => setAgents([]));
    refresh().catch(() =>
      showToast({ type: "error", title: "Could not load your links" }),
    );
  }, [refresh, showToast]);

  return (
    <div className="max-w-5xl! mx-auto! px-6! py-8!">
      <div className="flex items-start justify-between gap-4!">
        <SectionHead
          title="Hosted sessions"
          desc="Send someone a link. Your avatar runs the session with them and writes up the result."
        />
        <PrimaryButton
          onClick={() => setCreating(true)}
          disabled={agents.length === 0}
        >
          <Plus size={14} /> New link
        </PrimaryButton>
      </div>

      {agents.length === 0 && links !== null && (
        <Note>Create an agent first — a link runs one of your agents.</Note>
      )}

      {links === null ? (
        <div className="flex justify-center py-16!">
          <Spinner />
        </div>
      ) : links.length === 0 ? (
        <Empty />
      ) : (
        <div className="mt-2! flex flex-col gap-2.5!">
          {links.map((l) => (
            <LinkRow
              key={l.id}
              link={l}
              onOpen={() => setOpenId(l.id)}
              onChanged={refresh}
            />
          ))}
        </div>
      )}

      {creating && (
        <CreateModal
          agents={agents}
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            await refresh();
          }}
        />
      )}
      {openId && (
        <DetailModal
          linkId={openId}
          onClose={() => setOpenId(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}

// ── Pieces ──────────────────────────────────────────────────────────────────

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2! rounded-lg bg-amber-50 ring-1 ring-amber-200 px-3.5! py-2.5! text-[12.5px] text-amber-800 mb-4!">
      <AlertCircle size={14} className="mt-[1px] shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Empty() {
  return (
    <div className="mt-4! rounded-2xl border border-dashed border-[var(--line)] py-16! text-center">
      <ClipboardList size={26} className="mx-auto! text-[var(--muted)]" />
      <p className="mt-3! text-[14px] font-semibold text-[var(--ink)]">
        No links yet
      </p>
      <p className="mt-1! text-[12.5px] text-[var(--slate)] max-w-[340px]! mx-auto!">
        A link is one session with one person — an interview, a screening, an
        intake call. You get a scorecard when they hang up.
      </p>
    </div>
  );
}

function CopyButton({ link }: { link: InterviewLink }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(shareUrl(link)).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        });
      }}
      title="Copy the link to send"
      className="inline-flex items-center gap-1.5! rounded-lg border border-[var(--line)] bg-white px-2.5! py-1.5! text-[12px] font-semibold text-[var(--slate)] hover:bg-[var(--sidebar-hover)] transition-colors"
    >
      {done ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
      {done ? "Copied" : "Copy link"}
    </button>
  );
}

function LinkRow({
  link,
  onOpen,
  onChanged,
}: {
  link: InterviewLink;
  onOpen: () => void;
  onChanged: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const act = async (fn: () => Promise<unknown>, title: string) => {
    setBusy(true);
    try {
      await fn();
      await onChanged();
      showToast({ title });
    } catch (e) {
      showToast({
        type: "error",
        title: e instanceof Error ? e.message : "That didn't work",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onOpen}
      className="group cursor-pointer rounded-xl border border-[var(--line)] bg-white px-4! py-3.5! hover:shadow-sm transition-shadow"
    >
      <div className="flex items-center gap-3!">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2!">
            <span className="text-[14px] font-semibold text-[var(--ink)] truncate">
              {link.title}
            </span>
            <span
              className={`rounded-full px-2! py-[2px] text-[10.5px] font-semibold ring-1 ${STATUS_STYLE[link.status]}`}
            >
              {link.status}
            </span>
          </div>
          <p className="mt-0.5! text-[12px] text-[var(--slate)] truncate">
            {link.guest_name ? `${link.guest_name} · ` : ""}
            {link.agent_name} · {link.used_count}/{link.max_uses} used
            {link.result_count ? ` · ${link.result_count} result${link.result_count > 1 ? "s" : ""}` : ""}
          </p>
        </div>

        <div
          className="flex items-center gap-2! opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <CopyButton link={link} />
          {link.status === "used" && (
            <IconBtn
              title="Let them try again on this same link"
              busy={busy}
              onClick={() =>
                act(
                  () => updateInterviewLink(link.id, { reset_uses: true }),
                  "They can use the link again",
                )
              }
            >
              <RotateCcw size={14} />
            </IconBtn>
          )}
          {link.is_active && (
            <IconBtn
              title="Revoke — the link stops working immediately"
              busy={busy}
              onClick={() =>
                act(
                  () => updateInterviewLink(link.id, { is_active: false }),
                  "Link revoked",
                )
              }
            >
              <X size={14} />
            </IconBtn>
          )}
          <IconBtn
            title="Delete this link and its results"
            busy={busy}
            danger
            onClick={() => {
              if (
                !confirm(
                  `Delete "${link.title}"? Its results go too, and the link stops working.`,
                )
              )
                return;
              return act(() => deleteInterviewLink(link.id), "Link deleted");
            }}
          >
            <Trash2 size={14} />
          </IconBtn>
        </div>
      </div>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  busy,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void | Promise<void>;
  title: string;
  busy?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      disabled={busy}
      onClick={onClick}
      className={`w-8! h-8! grid place-items-center rounded-lg border border-[var(--line)] bg-white transition-colors disabled:opacity-40 ${
        danger
          ? "text-red-500 hover:bg-red-50"
          : "text-[var(--slate)] hover:bg-[var(--sidebar-hover)]"
      }`}
    >
      {busy ? <Loader2 size={13} className="animate-spin" /> : children}
    </button>
  );
}

// ── Create ──────────────────────────────────────────────────────────────────

const FIELD =
  "w-full rounded-lg border border-[var(--line)] bg-white px-3! py-2! text-[13px] text-[var(--ink)] outline-none focus:border-[var(--ink)]/30";

function CreateModal({
  agents,
  onClose,
  onCreated,
}: {
  agents: Agent[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [hours, setHours] = useState(168);
  const [maxUses, setMaxUses] = useState(1);
  const [criteria, setCriteria] = useState<Criterion[]>([
    { key: "", label: "", description: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<InterviewLink | null>(null);

  const clean = useMemo(
    () =>
      criteria
        .map((c) => ({
          key:
            (c.key || c.label)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_|_$/g, "")
              .slice(0, 64),
          label: c.label.trim(),
          description: (c.description || "").trim() || null,
        }))
        .filter((c) => c.key && c.label),
    [criteria],
  );

  // Two criteria that reduce to the same key would be rejected by the server;
  // say so here rather than losing the whole form to a 400.
  const dupKey = useMemo(() => {
    const seen = new Set<string>();
    for (const c of clean) {
      if (seen.has(c.key)) return c.key;
      seen.add(c.key);
    }
    return null;
  }, [clean]);

  const submit = async () => {
    setSaving(true);
    try {
      const link = await createInterviewLink({
        agent_id: agentId,
        title: title.trim(),
        brief: brief.trim(),
        guest_name: guestName.trim() || null,
        guest_email: guestEmail.trim() || null,
        scorecard: clean,
        expires_in_hours: hours,
        max_uses: maxUses,
      });
      setCreated(link);
      await onCreated();
    } catch (e) {
      showToast({
        type: "error",
        title: e instanceof Error ? e.message : "Could not create the link",
      });
    } finally {
      setSaving(false);
    }
  };

  // Once it exists, the only thing that matters is the URL.
  if (created) {
    return (
      <Modal
        title="Your link is ready"
        desc="Send this to the person you're inviting. It works once."
        onClose={onClose}
        footer={<PrimaryButton onClick={onClose}>Done</PrimaryButton>}
      >
        <div className="flex items-center gap-2! rounded-lg bg-[var(--sidebar)] ring-1 ring-[var(--line)] px-3! py-2.5!">
          <Link2 size={14} className="text-[var(--muted)] shrink-0" />
          <code className="flex-1 text-[12px] text-[var(--ink)] break-all">
            {shareUrl(created)}
          </code>
          <CopyButton link={created} />
        </div>
      </Modal>
    );
  }

  const ready = agentId && title.trim() && brief.trim() && !dupKey;

  return (
    <Modal
      title="New hosted session"
      desc="One link, one person, one task."
      wide
      onClose={onClose}
      footer={
        <>
          <GhostButton onClick={onClose}>Cancel</GhostButton>
          <PrimaryButton onClick={submit} loading={saving} disabled={!ready}>
            Create link
          </PrimaryButton>
        </>
      }
    >
      <div className="flex flex-col gap-4!">
        <div className="grid grid-cols-2 gap-4!">
          <div>
            <Label>Agent</Label>
            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className={FIELD}
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Title</Label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Backend Engineer screening"
              maxLength={200}
              className={FIELD}
            />
            <Hint>The guest sees this before they start.</Hint>
          </div>
        </div>

        <div>
          <Label>What should the avatar do?</Label>
          <textarea
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            rows={6}
            placeholder={
              "Screen this candidate for a senior backend role.\n\nAsk about:\n- the last system they designed, and what broke\n- how they handle concurrency\n- why they're looking\n\nKeep it to about 15 minutes."
            }
            maxLength={20000}
            className={`${FIELD} resize-y leading-relaxed`}
          />
          <Hint>
            Written to the avatar, not the guest. Be specific — this replaces
            its usual job for the length of the call.
          </Hint>
        </div>

        <div className="grid grid-cols-2 gap-4!">
          <div>
            <Label optional>Guest name</Label>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Priya"
              className={FIELD}
            />
            <Hint>The avatar greets them by name. Blank means they type it.</Hint>
          </div>
          <div>
            <Label optional>Guest email</Label>
            <input
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="priya@example.com"
              className={FIELD}
            />
            <Hint>For your records — nothing is sent from here.</Hint>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4!">
          <div>
            <Label>Expires in</Label>
            <select
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className={FIELD}
            >
              <option value={24}>24 hours</option>
              <option value={72}>3 days</option>
              <option value={168}>7 days</option>
              <option value={720}>30 days</option>
            </select>
          </div>
          <div>
            <Label>How many people</Label>
            <input
              type="number"
              min={1}
              max={100}
              value={maxUses}
              onChange={(e) =>
                setMaxUses(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
              }
              className={FIELD}
            />
            <Hint>
              1 is right for an interview. Raise it to reuse one link for a
              whole batch.
            </Hint>
          </div>
        </div>

        <div>
          <Label optional>What to rate them on</Label>
          <Hint>
            The avatar makes sure the call covers each of these, and you get a
            rating with evidence afterwards. Leave empty for a written summary
            only.
          </Hint>
          <div className="mt-2! flex flex-col gap-2!">
            {criteria.map((c, i) => (
              <div key={i} className="flex items-start gap-2!">
                <input
                  value={c.label}
                  onChange={(e) => {
                    const next = [...criteria];
                    next[i] = { ...next[i], label: e.target.value };
                    setCriteria(next);
                  }}
                  placeholder="Python depth"
                  className={`${FIELD} flex-[2]`}
                />
                <input
                  value={c.description || ""}
                  onChange={(e) => {
                    const next = [...criteria];
                    next[i] = { ...next[i], description: e.target.value };
                    setCriteria(next);
                  }}
                  placeholder="async, typing, real production work"
                  className={`${FIELD} flex-[3]`}
                />
                <button
                  onClick={() => setCriteria(criteria.filter((_, j) => j !== i))}
                  className="w-9! h-9! grid place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--sidebar-hover)] shrink-0"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          {dupKey && (
            <p className="mt-1.5! text-[12px] text-red-600">
              Two criteria come out the same ({dupKey}). Give them different
              names.
            </p>
          )}
          {criteria.length < 20 && (
            <GhostButton
              className="mt-2!"
              onClick={() =>
                setCriteria([...criteria, { key: "", label: "", description: "" }])
              }
            >
              <Plus size={13} /> Add
            </GhostButton>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1! text-[11.5px] text-[var(--muted)] leading-snug">
      {children}
    </p>
  );
}

// ── Detail + results ────────────────────────────────────────────────────────

function DetailModal({
  linkId,
  onClose,
  onChanged,
}: {
  linkId: string;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [detail, setDetail] = useState<LinkDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const live = { ok: true };
    getInterviewLink(linkId)
      .then((d) => live.ok && setDetail(d))
      .catch(
        (e) =>
          live.ok &&
          setError(e instanceof Error ? e.message : "Could not load this link"),
      );
    return () => {
      live.ok = false;
    };
  }, [linkId]);

  return (
    <Modal
      title={detail?.title || "Session"}
      desc={detail ? `${detail.agent_name} · ${detail.used_count}/${detail.max_uses} used` : undefined}
      wide
      onClose={() => {
        onChanged();
        onClose();
      }}
    >
      {error ? (
        <Note>{error}</Note>
      ) : !detail ? (
        <div className="flex justify-center py-10!">
          <Spinner />
        </div>
      ) : (
        <div className="flex flex-col gap-5!">
          <div className="flex items-center gap-2! rounded-lg bg-[var(--sidebar)] ring-1 ring-[var(--line)] px-3! py-2.5!">
            <Link2 size={14} className="text-[var(--muted)] shrink-0" />
            <code className="flex-1 text-[12px] text-[var(--ink)] break-all">
              {shareUrl(detail)}
            </code>
            <CopyButton link={detail} />
          </div>

          <div>
            <Label>The brief</Label>
            <pre className="whitespace-pre-wrap rounded-lg bg-[var(--sidebar)] ring-1 ring-[var(--line)] px-3! py-2.5! text-[12.5px] text-[var(--slate)] leading-relaxed font-sans">
              {detail.brief}
            </pre>
          </div>

          <div>
            <Label>Results</Label>
            {detail.results.length === 0 ? (
              <p className="text-[12.5px] text-[var(--muted)] mt-1!">
                Nothing yet. A result is written when the call ends.
              </p>
            ) : (
              <div className="mt-1! flex flex-col gap-3!">
                {detail.results.map((r) => (
                  <ResultCard key={r.id} result={r} criteria={detail.scorecard} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function ResultCard({
  result,
  criteria,
}: {
  result: InterviewResult;
  criteria: Criterion[];
}) {
  const labelFor = (key: string) =>
    criteria.find((c) => c.key === key)?.label ?? key;

  return (
    <div className="rounded-xl border border-[var(--line)] p-4!">
      <div className="flex items-center justify-between gap-3!">
        <div>
          <p className="text-[13px] font-semibold text-[var(--ink)]">
            {result.guest_name || "Guest"}
          </p>
          <p className="text-[11.5px] text-[var(--muted)]">
            {result.created_at
              ? new Date(result.created_at).toLocaleString()
              : ""}
          </p>
        </div>
        {result.recommendation && (
          <span
            className={`rounded-full px-2.5! py-1! text-[11px] font-semibold ${REC_STYLE[result.recommendation]}`}
          >
            {REC_LABEL[result.recommendation]}
          </span>
        )}
      </div>

      {result.status === "failed" && (
        <div className="mt-2.5!">
          <Note>{result.summary || "This session could not be scored."}</Note>
        </div>
      )}

      {result.status !== "failed" && result.summary && (
        <p className="mt-2.5! text-[12.5px] text-[var(--slate)] leading-relaxed">
          {result.summary}
        </p>
      )}

      {Object.keys(result.scores).length > 0 && (
        <div className="mt-3! flex flex-col gap-2!">
          {Object.entries(result.scores).map(([key, s]) => (
            <div key={key} className="flex items-start gap-3!">
              <div className="w-[150px]! shrink-0">
                <p className="text-[12px] font-semibold text-[var(--ink)]">
                  {labelFor(key)}
                </p>
                {/* A null rating means the call never covered it — showing a
                    zero here would read as a bad answer rather than no answer. */}
                <p className="text-[11.5px] text-[var(--muted)]">
                  {s.rating === null ? "Not covered" : `${s.rating} / 5`}
                </p>
              </div>
              <p className="flex-1 text-[12px] text-[var(--slate)] leading-relaxed">
                {s.evidence}
              </p>
            </div>
          ))}
        </div>
      )}

      {result.status === "partial" && (
        <p className="mt-3! text-[11.5px] text-amber-700">
          Some of the scorecard wasn&apos;t covered on the call.
        </p>
      )}
    </div>
  );
}
