"use client";

/**
 * The guest's page for a hosted session.
 *
 * Someone is sent a link, opens it, and talks to the avatar. They are not a
 * user of this product and will never see the dashboard, so this page assumes
 * nothing: no sign-in, no jargon, and every failure says what to do next.
 *
 * It never shows the brief or the scorecard — the guest must not be able to
 * read what they are being assessed on.
 */

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Mic, Clock } from "lucide-react";
import { ConversationView } from "../../widget/conversationview";
import {
  getPublicInterview,
  startInterview,
  type PublicLink,
  type StartedSession,
} from "@/lib/api/interviews";

interface PageProps {
  params: Promise<{ token: string }>;
}

/**
 * Where the resume key lives.
 *
 * sessionStorage, not localStorage: it survives a reload and an accidental
 * back-navigation, which is the whole point, but it is gone when the tab
 * closes and is never written to disk. Keyed by token so two links open in
 * two tabs do not overwrite each other.
 */
const resumeKeyFor = (token: string) => `interview_resume_${token}`;

function readResumeKey(token: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.sessionStorage.getItem(resumeKeyFor(token)) || undefined;
  } catch {
    return undefined;
  }
}

function writeResumeKey(token: string, key: string) {
  try {
    window.sessionStorage.setItem(resumeKeyFor(token), key);
  } catch {
    /* private mode — a refresh will simply be refused, which is correct */
  }
}

export default function InterviewPage({ params }: PageProps) {
  const { token } = use(params);

  const [info, setInfo] = useState<PublicLink | null>(null);
  const [session, setSession] = useState<StartedSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [name, setName] = useState("");
  const started = useRef(false);

  useEffect(() => {
    let alive = true;
    getPublicInterview(token)
      .then((d) => alive && setInfo(d))
      .catch(
        (e) =>
          alive &&
          setError(
            e instanceof Error
              ? e.message
              : "This link is not valid. Please ask for a new one.",
          ),
      );
    return () => {
      alive = false;
    };
  }, [token]);

  const begin = useCallback(async () => {
    // Guard the double-click: the second one would be refused by the server
    // as a spent use, and the guest would see their own link die.
    if (started.current) return;
    started.current = true;
    setStarting(true);
    setError(null);
    try {
      const s = await startInterview(token, {
        guest_name: name.trim() || undefined,
        resume_key: readResumeKey(token),
      });
      writeResumeKey(token, s.resume_key);
      setSession(s);
    } catch (e) {
      started.current = false;
      setStarting(false);
      setError(
        e instanceof Error
          ? e.message
          : "This session could not be started. Please ask for a new link.",
      );
    }
  }, [token, name]);

  // One stable object per session. ConversationView's connect effect depends
  // on `grant`; a fresh literal on every render would re-run it, and its
  // cleanup disconnects the call while the connect-once guard stops it from
  // ever reconnecting — stranding the guest mid-interview.
  const grant = useMemo(
    () =>
      session
        ? { token: session.token, room: session.room, livekit_url: session.livekit_url }
        : undefined,
    [session],
  );

  // ── In the call ───────────────────────────────────────────────────────────
  if (session && info) {
    return (
      <div className="w-screen h-screen overflow-hidden bg-[#11141a]">
        <ConversationView
          agent={{
            id: "hosted",
            name: info.agent_name,
            avatar_id: info.avatar_id || undefined,
            musetalk_avatar_id: info.musetalk_avatar_id,
            language: info.language || undefined,
          }}
          roomName={session.room}
          userIdentity={session.identity}
          grant={grant}
          standalone
          guestName={name}
        />
      </div>
    );
  }

  // ── Something is wrong ────────────────────────────────────────────────────
  if (error) {
    return (
      <Shell>
        <AlertTriangle size={26} className="text-amber-400" />
        <h1 className="text-[15px] font-semibold text-white">
          This session isn&apos;t available
        </h1>
        <p className="text-[12.5px] text-white/60 max-w-[320px]!">{error}</p>
      </Shell>
    );
  }

  // ── Loading ───────────────────────────────────────────────────────────────
  if (!info) {
    return (
      <Shell>
        <div className="w-7! h-7! border-2 border-white/20 border-t-cyan-400 rounded-full animate-spin" />
        <span className="text-[12px] font-semibold text-white/60">Loading…</span>
      </Shell>
    );
  }

  // ── The lobby ─────────────────────────────────────────────────────────────
  const expires = info.expires_at ? new Date(info.expires_at) : null;

  return (
    <Shell>
      <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-400/80 font-semibold">
        You&apos;ve been invited
      </p>
      <h1 className="text-[20px] font-semibold text-white text-center max-w-[420px]!">
        {info.title}
      </h1>
      <p className="text-[12.5px] text-white/60 text-center max-w-[380px]!">
        {info.guest_name ? `${info.guest_name}, you` : "You"} will be speaking
        with {info.agent_name}. It works like a normal conversation — just talk,
        and take your time.
      </p>

      {!info.guest_name && (
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          maxLength={200}
          className="w-[260px]! px-3! py-2! rounded-lg bg-white/5 border border-white/10 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-cyan-400/50"
        />
      )}

      <div className="flex items-center gap-2! text-[11.5px] text-white/40">
        <Mic size={13} />
        <span>Your microphone will be used. Headphones help.</span>
      </div>

      <button
        onClick={begin}
        disabled={starting || !info.can_start}
        className="mt-1! px-6! py-2.5! rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-white/10 disabled:text-white/40 text-[13px] font-semibold text-[#06131a] transition-colors"
      >
        {starting
          ? "Starting…"
          : info.can_start
            ? "Start"
            : "This link has been used"}
      </button>

      {expires && info.can_start && (
        <div className="flex items-center gap-1.5! text-[11px] text-white/35">
          <Clock size={11} />
          <span>Available until {expires.toLocaleString()}</span>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center h-screen gap-3.5! p-6! text-center bg-[#11141a]">
      {children}
    </div>
  );
}
