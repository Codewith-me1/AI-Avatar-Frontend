// "use client";

// import { useEffect, useRef, useState, useCallback } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import { Mic, MicOff, PhoneOff, RefreshCw } from "lucide-react";
// import { apiClient } from "@/lib/api/client";
// import { LiveAvatarRoom } from "@/components/avatar/Liveavatarroom";
// import { useLiveKitRoom } from "@/hooks/Uselivekitroom";
// import { DEFAULT_AVATAR, AVATAR_OPTIONS } from "@/components/avatar/Avatars";
// import type { Agent } from "@/types";

// interface ConversationViewProps {
//   agent: Agent & { avatar_id?: string };
//   roomName?: string;
//   userIdentity?: string;
// }

// export function ConversationView({
//   agent,
//   roomName,
//   userIdentity,
// }: ConversationViewProps) {
//   const {
//     videoRef,
//     state,
//     connect,
//     disconnect,
//     isMicEnabled,
//     toggleMic,
//     error,
//     hasVideo,
//     isAgentSpeaking,
//   } = useLiveKitRoom();

//   const initialAvatar =
//     AVATAR_OPTIONS.find((a) => a.id === agent.avatar_id) ?? DEFAULT_AVATAR;
//   const [selectedAvatar] = useState(initialAvatar);
//   const connectionAttempted = useRef(false);

//   // ── Auto-Connect on Page Load ──────────────────────────────────────────────
//   useEffect(() => {
//     if (!connectionAttempted.current) {
//       connectionAttempted.current = true;
//       connect(agent.id, roomName, userIdentity).catch((err) =>
//         console.error("Automated session token acquisition failed:", err),
//       );
//     }

//     // Auto-disconnect if parent window kills or unmounts the iframe
//     return () => {
//       disconnect();
//     };
//   }, [agent.id, roomName, userIdentity, connect, disconnect]);

//   const isConnecting = ["connecting", "connected", "agent_joining"].includes(
//     state,
//   );
//   const isSessionActive = state === "avatar_ready";

//   const waveformPatterns = [
//     ["20%", "60%", "30%", "80%", "20%"],
//     ["20%", "80%", "40%", "100%", "20%"],
//     ["20%", "50%", "90%", "40%", "20%"],
//     ["20%", "100%", "50%", "80%", "20%"],
//     ["20%", "70%", "30%", "60%", "20%"],
//   ];
//   useEffect(() => {
//     if (!isSessionActive) return;
//     let raf: number;
//     let ctx: AudioContext;

//     navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
//       ctx = new AudioContext();
//       const analyser = ctx.createAnalyser();
//       analyser.fftSize = 32; // 16 bins, use first 8
//       analyser.smoothingTimeConstant = 0.6;
//       ctx.createMediaStreamSource(stream).connect(analyser);
//       const data = new Uint8Array(analyser.frequencyBinCount);

//       const send = () => {
//         analyser.getByteFrequencyData(data);
//         window.parent?.postMessage(
//           {
//             type: "VOICE_AGENT_AUDIO_DATA",
//             bins: Array.from(data.slice(1, 9)), // bins 1-8 = voice range
//             speaking: isAgentSpeaking,
//           },
//           "*",
//         );
//         raf = requestAnimationFrame(send);
//       };
//       send();
//     });

//     return () => {
//       cancelAnimationFrame(raf);
//       ctx?.close();
//     };
//   }, [isSessionActive, isAgentSpeaking]);

//   return (
//     <div className="relative w-full h-full bg-[#11141a] text-white overflow-hidden select-none">
//       {/* ── Immersive Full-Screen Visual Core ─────────────────────────────── */}
//       <div className="absolute inset-0 w-full h-full z-0">
//         {hasVideo ? (
//           <LiveAvatarRoom
//             videoRef={videoRef}
//             state={state}
//             avatar={selectedAvatar}
//             agentName={agent.name}
//             error={error}
//           />
//         ) : (
//           <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
//             {/* Pulsing ambient aura behind the speech waveform bars */}
//             <motion.div
//               animate={{
//                 scale: isAgentSpeaking ? [1, 1.15, 1] : 1,
//                 opacity: isAgentSpeaking ? 0.25 : 0.05,
//               }}
//               transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
//               className="absolute w-72 h-72 bg-indigo-500/30 blur-3xl rounded-full pointer-events-none"
//             />

//             <div className="flex items-center gap-2 h-20 z-10">
//               {[0, 1, 2, 3, 4].map((i) => (
//                 <motion.div
//                   key={i}
//                   animate={{
//                     height: isAgentSpeaking ? waveformPatterns[i] : "12%",
//                   }}
//                   transition={{
//                     duration: 0.5 + i * 0.08,
//                     repeat: Infinity,
//                     ease: "easeInOut",
//                   }}
//                   className={`w-3 rounded-full transition-colors duration-300 ${
//                     isAgentSpeaking
//                       ? "bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]"
//                       : "bg-white/20"
//                   }`}
//                 />
//               ))}
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── Status HUD Layer ────────────────────────────────────────────────── */}
//       <div className="absolute top-4 left-0 right-0 mx-auto text-center z-20 pointer-events-none">
//         <AnimatePresence mode="wait">
//           {isConnecting && (
//             <motion.div
//               initial={{ opacity: 0, y: -10 }}
//               animate={{ opacity: 1, y: 0 }}
//               exit={{ opacity: 0 }}
//               className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-white/80"
//             >
//               <RefreshCw size={12} className="animate-spin text-cyan-400" />
//               <span>
//                 {state === "agent_joining"
//                   ? "Agent entering..."
//                   : "Establishing WebRTC pipeline..."}
//               </span>
//             </motion.div>
//           )}
//         </AnimatePresence>
//       </div>

//       {/* ── Floating Overlay Controls (Aggregated Action Bar) ────────────────── */}
//       <div className="absolute bottom-6 left-0 right-0 z-30 flex flex-col items-center gap-3 pointer-events-none">
//         {/* Disconnected / Error States Call-To-Action Overlay */}
//         {["idle", "disconnected", "error"].includes(state) && (
//           <motion.button
//             initial={{ opacity: 0, scale: 0.9 }}
//             animate={{ opacity: 1, scale: 1 }}
//             className="pointer-events-auto px-5 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-xs shadow-xl tracking-wide flex items-center gap-2 transition-colors"
//             onClick={() => connect(agent.id, roomName, userIdentity)}
//           >
//             <RefreshCw size={14} />
//             <span>Reconnect Session</span>
//           </motion.button>
//         )}

//         {/* Live Audio Session HUD controls */}
//         {isSessionActive && (
//           <motion.div
//             initial={{ opacity: 0, y: 15 }}
//             animate={{ opacity: 1, y: 0 }}
//             className="pointer-events-auto flex items-center gap-4 px-4 py-3 rounded-full bg-black/50 backdrop-blur-lg border border-white/10 shadow-2xl"
//           >
//             {/* Mic Action button */}
//             <button
//               onClick={toggleMic}
//               className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
//                 isMicEnabled
//                   ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
//                   : "bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30"
//               }`}
//               title={isMicEnabled ? "Mute Microphone" : "Unmute Microphone"}
//             >
//               {isMicEnabled ? <Mic size={16} /> : <MicOff size={16} />}
//             </button>

//             <div className="w-px h-6 bg-white/10" />

//             {/* Direct Hangup Trigger */}
//             <button
//               onClick={disconnect}
//               className="w-11 h-11 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 text-white transition-colors border border-red-500/20 shadow-lg"
//               title="End Conversation"
//             >
//               <PhoneOff size={16} />
//             </button>
//           </motion.div>
//         )}
//       </div>
//     </div>
//   );
// }

// Working on a new version of the ConversationView component that is more streamlined and focused on the core functionality of connecting to a voice session, handling mic toggling, and displaying the avatar. The new version will remove some of the more complex state management and focus on providing a clear and responsive user interface for the voice sandbox test.
// "use client";

// import { useEffect, useRef, useState } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import { Mic, MicOff, PhoneOff, RefreshCw } from "lucide-react";
// import { LiveAvatarRoom } from "@/components/avatar/Liveavatarroom";
// import { useLiveKitRoom } from "@/hooks/Uselivekitroom";
// import { DEFAULT_AVATAR, AVATAR_OPTIONS } from "@/components/avatar/Avatars";
// import type { Agent } from "@/types";

// interface ConversationViewProps {
//   agent: Agent & { avatar_id?: string };
//   roomName?: string;
//   userIdentity?: string;
// }

// export function ConversationView({
//   agent,
//   roomName,
//   userIdentity,
// }: ConversationViewProps) {
//   const {
//     videoRef,
//     state,
//     connect,
//     disconnect,
//     isMicEnabled,
//     toggleMic,
//     error,
//     hasVideo,
//     isAgentSpeaking,
//   } = useLiveKitRoom();

//   const initialAvatar =
//     AVATAR_OPTIONS.find((a) => a.id === agent.avatar_id) ?? DEFAULT_AVATAR;
//   const [selectedAvatar] = useState(initialAvatar);
//   const connectionAttempted = useRef(false);

//   // ── Connection Logic ──────────────────────────────────────────────
//   useEffect(() => {
//     // Only connect once, but ensure it handles WebRTC cleanly
//     if (!connectionAttempted.current) {
//       connectionAttempted.current = true;
//       connect(agent.id, roomName, userIdentity).catch((err) =>
//         console.error("Automated session token acquisition failed:", err),
//       );
//     }

//     return () => {
//       disconnect();
//     };
//   }, [agent.id, roomName, userIdentity, connect, disconnect]);

//   const isConnecting = ["connecting", "connected", "agent_joining"].includes(
//     state,
//   );
//   const isSessionActive = state === "avatar_ready";

//   // Inside ConversationView, after the existing hooks/state:

//   // ── Bridge: parent widget (widget.js) → iframe controls ──────────────
//   useEffect(() => {
//     function handleParentMessage(event: MessageEvent) {
//       const data = event.data;
//       if (!data || !data.type) return;

//       switch (data.type) {
//         case "VOICE_AGENT_MIC_TOGGLE": {
//           // Only toggle if the requested state differs from current
//           if (data.enabled !== isMicEnabled) {
//             toggleMic();
//           }
//           break;
//         }
//         case "VOICE_AGENT_SPEAKER_TOGGLE": {
//           document.querySelectorAll("audio").forEach((el) => {
//             (el as HTMLAudioElement).muted = !data.enabled;
//           });
//           break;
//         }
//         case "VOICE_AGENT_DISCONNECT": {
//           disconnect();
//           break;
//         }
//       }
//     }

//     window.addEventListener("message", handleParentMessage);
//     return () => window.removeEventListener("message", handleParentMessage);
//   }, [isMicEnabled, toggleMic, disconnect]);

//   // ── Report mic state back so the parent's icon stays in sync ──────────
//   useEffect(() => {
//     if (!isSessionActive) return;
//     window.parent.postMessage(
//       { type: "VOICE_AGENT_MIC_STATE", enabled: isMicEnabled },
//       "*",
//     );
//   }, [isMicEnabled, isSessionActive]);

//   // ── Tell the parent when the avatar is actually ready ─────────────────
//   useEffect(() => {
//     if (isSessionActive) {
//       window.parent.postMessage({ type: "VOICE_AGENT_READY" }, "*");
//     }
//   }, [isSessionActive]);

//   const waveformPatterns = [
//     ["20%", "60%", "30%", "80%", "20%"],
//     ["20%", "80%", "40%", "100%", "20%"],
//     ["20%", "50%", "90%", "40%", "20%"],
//     ["20%", "100%", "50%", "80%", "20%"],
//     ["20%", "70%", "30%", "60%", "20%"],
//   ];

//   return (
//     <div className="relative w-full h-full bg-[#11141a] text-white overflow-hidden select-none">
//       {/* ── Immersive Full-Screen Visual Core ─────────────────────────────── */}
//       <div className="absolute inset-0 w-full h-full z-0">
//         {/* Force a click-to-play overlay if the browser blocks autoplay */}
//         {hasVideo && state === "avatar_ready" && (
//           <LiveAvatarRoom
//             videoRef={videoRef}
//             state={state}
//             avatar={selectedAvatar}
//             agentName={agent.name}
//             error={error}
//           />
//         )}

//         {/* Render fallback ONLY if video is truly not present or still connecting */}
//         {(!hasVideo || state !== "avatar_ready") && (
//           <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
//             <motion.div
//               animate={{
//                 scale: isAgentSpeaking ? [1, 1.15, 1] : 1,
//                 opacity: isAgentSpeaking ? 0.25 : 0.05,
//               }}
//               transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
//               className="absolute w-72 h-72 bg-indigo-500/30 blur-3xl rounded-full pointer-events-none"
//             />

//             <div className="flex items-center gap-2 h-20 z-10">
//               {[0, 1, 2, 3, 4].map((i) => (
//                 <motion.div
//                   key={i}
//                   animate={{
//                     height: isAgentSpeaking ? waveformPatterns[i] : "12%",
//                   }}
//                   transition={{
//                     duration: 0.5 + i * 0.08,
//                     repeat: Infinity,
//                     ease: "easeInOut",
//                   }}
//                   className={`w-3 rounded-full transition-colors duration-300 ${
//                     isAgentSpeaking
//                       ? "bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]"
//                       : "bg-white/20"
//                   }`}
//                 />
//               ))}
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── Status HUD Layer ────────────────────────────────────────────────── */}
//       <div className="absolute top-4 left-0 right-0 mx-auto text-center z-20 pointer-events-none">
//         <AnimatePresence mode="wait">
//           {isConnecting && (
//             <motion.div
//               initial={{ opacity: 0, y: -10 }}
//               animate={{ opacity: 1, y: 0 }}
//               exit={{ opacity: 0 }}
//               className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-white/80"
//             >
//               <RefreshCw size={12} className="animate-spin text-cyan-400" />
//               <span>
//                 {state === "agent_joining"
//                   ? "Avatar entering room..."
//                   : "Establishing WebRTC pipeline..."}
//               </span>
//             </motion.div>
//           )}
//         </AnimatePresence>
//       </div>

//       {/* ── Floating Overlay Controls ────────────────────────────────────────── */}
//       <div className="absolute bottom-6 left-0 right-0 z-30 flex flex-col items-center gap-3 pointer-events-none">
//         {/* Autoplay / Blocked State Override */}
//         {hasVideo && state === "avatar_ready" && !isSessionActive && (
//           <motion.button
//             className="pointer-events-auto px-6 py-3 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-sm shadow-xl flex items-center gap-2"
//             onClick={() => {
//               // A physical click forces the browser to allow the video tag to play
//               videoRef.current?.play();
//             }}
//           >
//             Click to Start Video
//           </motion.button>
//         )}

//         {/* Disconnected / Error States */}
//         {["idle", "disconnected", "error"].includes(state) && (
//           <motion.button
//             initial={{ opacity: 0, scale: 0.9 }}
//             animate={{ opacity: 1, scale: 1 }}
//             className="pointer-events-auto px-5 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-xs shadow-xl tracking-wide flex items-center gap-2 transition-colors"
//             onClick={() => connect(agent.id, roomName, userIdentity)}
//           >
//             <RefreshCw size={14} />
//             <span>Reconnect Session</span>
//           </motion.button>
//         )}

//         {/* Live Audio Session HUD controls */}
//         {isSessionActive && (
//           <motion.div
//             initial={{ opacity: 0, y: 15 }}
//             animate={{ opacity: 1, y: 0 }}
//             className="pointer-events-auto flex items-center gap-4 px-4 py-3 rounded-full bg-black/50 backdrop-blur-lg border border-white/10 shadow-2xl"
//           >
//             <button
//               onClick={toggleMic}
//               className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
//                 isMicEnabled
//                   ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
//                   : "bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30"
//               }`}
//             >
//               {isMicEnabled ? <Mic size={16} /> : <MicOff size={16} />}
//             </button>

//             <div className="w-px h-6 bg-white/10" />

//             <button
//               onClick={disconnect}
//               className="w-11 h-11 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 text-white transition-colors border border-red-500/20 shadow-lg"
//             >
//               <PhoneOff size={16} />
//             </button>
//           </motion.div>
//         )}
//       </div>
//     </div>
//   );
// }

// "use client";

// import { useEffect, useRef, useState, useCallback } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import { Mic, MicOff, PhoneOff, RefreshCw, MessageSquare } from "lucide-react";
// import { LiveAvatarRoom } from "@/components/avatar/Liveavatarroom";
// import { useLiveKitRoom } from "@/hooks/Uselivekitroom";
// import { DEFAULT_AVATAR, AVATAR_OPTIONS } from "@/components/avatar/Avatars";
// import { ChatPanel, type ChatMessage } from "@/components/avatar/ChatPanel";
// import type { Agent } from "@/types";

// interface ConversationViewProps {
//   agent: Agent & { avatar_id?: string };
//   roomName?: string;
//   userIdentity?: string;
// }

// export function ConversationView({
//   agent,
//   roomName,
//   userIdentity,
// }: ConversationViewProps) {
//   const liveKitRoom = useLiveKitRoom();
//   const {
//     videoRef,
//     state,
//     connect,
//     disconnect,
//     isMicEnabled,
//     toggleMic,
//     error,
//     hasVideo,
//     isAgentSpeaking,
//   } = liveKitRoom;
//   const room = (liveKitRoom as any).room;

//   const initialAvatar =
//     AVATAR_OPTIONS.find((a) => a.id === agent.avatar_id) ?? DEFAULT_AVATAR;
//   const [selectedAvatar] = useState(initialAvatar);
//   const connectionAttempted = useRef(false);

//   // ── Chat state ─────────────────────────────────────────────────────
//   const [chatOpen, setChatOpen] = useState(false);
//   const [messages, setMessages] = useState<ChatMessage[]>([]);

//   // Upsert a transcript segment (streams update the same segment id as the
//   // text firms up, then mark it final).
//   const upsertMessage = useCallback(
//     (id: string, from: "user" | "agent", text: string, final: boolean) => {
//       setMessages((prev) => {
//         const i = prev.findIndex((m) => m.id === id);
//         if (i === -1) return [...prev, { id, from, text, final }];
//         const next = [...prev];
//         next[i] = { ...next[i], text, final };
//         return next;
//       });
//     },
//     [],
//   );

//   // ── Connection Logic ──────────────────────────────────────────────
//   useEffect(() => {
//     if (!connectionAttempted.current) {
//       connectionAttempted.current = true;
//       connect(agent.id, roomName, userIdentity).catch((err) =>
//         console.error("Automated session token acquisition failed:", err),
//       );
//     }
//     return () => {
//       disconnect();
//     };
//   }, [agent.id, roomName, userIdentity, connect, disconnect]);

//   // ── Transcription listener: agent + user speech → chat messages ────
//   // The agent session publishes text streams on topic "lk.transcription":
//   //  - the agent's own replies
//   //  - the user's speech-to-text
//   // Segments stream in with attributes: lk.segment_id (stable id) and
//   // lk.transcribed_track_id (present when it's the USER's transcribed audio).
//   useEffect(() => {
//     if (!room) return;
//     const handler = async (reader: any, participantInfo: any) => {
//       try {
//         const attrs: Record<string, string> = reader.info?.attributes ?? {};
//         const segId =
//           attrs["lk.segment_id"] || `${Date.now()}-${Math.random()}`;
//         const transcribedTrack = attrs["lk.transcribed_track_id"];
//         // If the stream references a transcribed track, check whether that
//         // track belongs to US (the local participant) → it's the user's words.
//         let isUser = false;
//         if (transcribedTrack && room.localParticipant) {
//           const pubs = Array.from(
//             room.localParticipant.trackPublications?.values?.() ?? [],
//           ) as any[];
//           isUser = pubs.some((p) => p?.trackSid === transcribedTrack);
//         }
//         const final = attrs["lk.transcription_final"] === "true";
//         const text = await reader.readAll();
//         if (text && text.trim()) {
//           upsertMessage(segId, isUser ? "user" : "agent", text, final);
//         }
//       } catch (e) {
//         console.warn("[chat] transcription stream error", e);
//       }
//     };
//     try {
//       room.registerTextStreamHandler("lk.transcription", handler);
//     } catch (e) {
//       // Handler may already be registered on reconnects — safe to ignore
//       console.warn("[chat] register handler:", e);
//     }
//     return () => {
//       try {
//         room.unregisterTextStreamHandler?.("lk.transcription");
//       } catch {}
//     };
//   }, [room, upsertMessage]);

//   // ── Send a typed message: appears in chat + the avatar answers it ──
//   const sendChat = useCallback(
//     async (text: string) => {
//       // Show the user's typed message immediately (typed input isn't echoed
//       // back through the transcription topic).
//       upsertMessage(`local-${Date.now()}`, "user", text, true);
//       try {
//         // Topic "lk.chat" = agent text input → LLM → TTS → avatar speaks.
//         await room?.localParticipant?.sendText(text, { topic: "lk.chat" });
//       } catch (e) {
//         console.error("[chat] send failed", e);
//       }
//     },
//     [room, upsertMessage],
//   );

//   const isConnecting = ["connecting", "connected", "agent_joining"].includes(
//     state,
//   );
//   const isSessionActive = state === "avatar_ready";

//   // ── Bridge: parent widget (widget.js) → iframe controls ──────────────
//   useEffect(() => {
//     function handleParentMessage(event: MessageEvent) {
//       const data = event.data;
//       if (!data || !data.type) return;

//       switch (data.type) {
//         case "VOICE_AGENT_MIC_TOGGLE": {
//           if (data.enabled !== isMicEnabled) {
//             toggleMic();
//           }
//           break;
//         }
//         case "VOICE_AGENT_SPEAKER_TOGGLE": {
//           document.querySelectorAll("audio").forEach((el) => {
//             (el as HTMLAudioElement).muted = !data.enabled;
//           });
//           break;
//         }
//         case "VOICE_AGENT_CAPTIONS_TOGGLE": {
//           // The widget's chat bubble button toggles the chat panel
//           setChatOpen((v) => !v);
//           break;
//         }
//         case "VOICE_AGENT_DISCONNECT": {
//           disconnect();
//           break;
//         }
//       }
//     }

//     window.addEventListener("message", handleParentMessage);
//     return () => window.removeEventListener("message", handleParentMessage);
//   }, [isMicEnabled, toggleMic, disconnect]);

//   // ── Report chat open/closed so the parent can widen the card ─────────
//   useEffect(() => {
//     window.parent.postMessage(
//       { type: "VOICE_AGENT_CHAT_STATE", open: chatOpen },
//       "*",
//     );
//   }, [chatOpen]);

//   // ── Report mic state back so the parent's icon stays in sync ──────────
//   useEffect(() => {
//     if (!isSessionActive) return;
//     window.parent.postMessage(
//       { type: "VOICE_AGENT_MIC_STATE", enabled: isMicEnabled },
//       "*",
//     );
//   }, [isMicEnabled, isSessionActive]);

//   // ── Tell the parent when the avatar is actually ready ─────────────────
//   useEffect(() => {
//     if (isSessionActive) {
//       window.parent.postMessage({ type: "VOICE_AGENT_READY" }, "*");
//     }
//   }, [isSessionActive]);

//   const waveformPatterns = [
//     ["20%", "60%", "30%", "80%", "20%"],
//     ["20%", "80%", "40%", "100%", "20%"],
//     ["20%", "50%", "90%", "40%", "20%"],
//     ["20%", "100%", "50%", "80%", "20%"],
//     ["20%", "70%", "30%", "60%", "20%"],
//   ];

//   return (
//     <div className="relative w-full h-full bg-[#11141a] text-white overflow-hidden select-none">
//       {/* ── Immersive Full-Screen Visual Core ─────────────────────────────── */}
//       <div
//         className="absolute inset-y-0 left-0 z-0 transition-all duration-300"
//         style={{ right: chatOpen ? 270 : 0 }}
//       >
//         {hasVideo && state === "avatar_ready" && (
//           <LiveAvatarRoom
//             videoRef={videoRef}
//             state={state}
//             avatar={selectedAvatar}
//             agentName={agent.name}
//             error={error}
//           />
//         )}

//         {(!hasVideo || state !== "avatar_ready") && (
//           <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
//             <motion.div
//               animate={{
//                 scale: isAgentSpeaking ? [1, 1.15, 1] : 1,
//                 opacity: isAgentSpeaking ? 0.25 : 0.05,
//               }}
//               transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
//               className="absolute w-72 h-72 bg-indigo-500/30 blur-3xl rounded-full pointer-events-none"
//             />
//             <div className="flex items-center gap-2 h-20 z-10">
//               {[0, 1, 2, 3, 4].map((i) => (
//                 <motion.div
//                   key={i}
//                   animate={{
//                     height: isAgentSpeaking ? waveformPatterns[i] : "12%",
//                   }}
//                   transition={{
//                     duration: 0.5 + i * 0.08,
//                     repeat: Infinity,
//                     ease: "easeInOut",
//                   }}
//                   className={`w-3 rounded-full transition-colors duration-300 ${
//                     isAgentSpeaking
//                       ? "bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]"
//                       : "bg-white/20"
//                   }`}
//                 />
//               ))}
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── Chat side panel ─────────────────────────────────────────────────── */}
//       <AnimatePresence>
//         {chatOpen && (
//           <ChatPanel
//             messages={messages}
//             onSend={sendChat}
//             onClose={() => setChatOpen(false)}
//           />
//         )}
//       </AnimatePresence>

//       {/* ── Status HUD Layer ────────────────────────────────────────────────── */}
//       <div className="absolute top-4 left-0 right-0 mx-auto text-center z-20 pointer-events-none">
//         <AnimatePresence mode="wait">
//           {isConnecting && (
//             <motion.div
//               initial={{ opacity: 0, y: -10 }}
//               animate={{ opacity: 1, y: 0 }}
//               exit={{ opacity: 0 }}
//               className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-white/80"
//             >
//               <RefreshCw size={12} className="animate-spin text-cyan-400" />
//               <span>
//                 {state === "agent_joining"
//                   ? "Avatar entering room..."
//                   : "Establishing WebRTC pipeline..."}
//               </span>
//             </motion.div>
//           )}
//         </AnimatePresence>
//       </div>

//       {/* ── Floating Overlay Controls ────────────────────────────────────────── */}
//       <div
//         className="absolute bottom-6 left-0 z-30 flex flex-col items-center gap-3 pointer-events-none transition-all duration-300"
//         style={{ right: chatOpen ? 270 : 0 }}
//       >
//         {hasVideo && state === "avatar_ready" && !isSessionActive && (
//           <motion.button
//             className="pointer-events-auto px-6 py-3 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-sm shadow-xl flex items-center gap-2"
//             onClick={() => {
//               videoRef.current?.play();
//             }}
//           >
//             Click to Start Video
//           </motion.button>
//         )}

//         {["idle", "disconnected", "error"].includes(state) && (
//           <motion.button
//             initial={{ opacity: 0, scale: 0.9 }}
//             animate={{ opacity: 1, scale: 1 }}
//             className="pointer-events-auto px-5 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-xs shadow-xl tracking-wide flex items-center gap-2 transition-colors"
//             onClick={() => connect(agent.id, roomName, userIdentity)}
//           >
//             <RefreshCw size={14} />
//             <span>Reconnect Session</span>
//           </motion.button>
//         )}

//         {isSessionActive && (
//           <motion.div
//             initial={{ opacity: 0, y: 15 }}
//             animate={{ opacity: 1, y: 0 }}
//             className="pointer-events-auto flex items-center gap-4 px-4 py-3 rounded-full bg-black/50 backdrop-blur-lg border border-white/10 shadow-2xl"
//           >
//             <button
//               onClick={toggleMic}
//               className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
//                 isMicEnabled
//                   ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
//                   : "bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30"
//               }`}
//             >
//               {isMicEnabled ? <Mic size={16} /> : <MicOff size={16} />}
//             </button>

//             <button
//               onClick={() => setChatOpen((v) => !v)}
//               className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
//                 chatOpen
//                   ? "bg-indigo-500/30 border-indigo-400/50 text-indigo-200"
//                   : "bg-white/10 border-white/20 text-white hover:bg-white/20"
//               }`}
//               title="Chat"
//             >
//               <MessageSquare size={16} />
//             </button>

//             <div className="w-px h-6 bg-white/10" />

//             <button
//               onClick={disconnect}
//               className="w-11 h-11 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 text-white transition-colors border border-red-500/20 shadow-lg"
//             >
//               <PhoneOff size={16} />
//             </button>
//           </motion.div>
//         )}
//       </div>
//     </div>
//   );
// }
// "use client";

// import { useEffect, useRef, useState, useCallback } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import { Mic, MicOff, PhoneOff, RefreshCw, MessageSquare } from "lucide-react";
// import { LiveAvatarRoom } from "@/components/avatar/Liveavatarroom";
// import { useLiveKitRoom } from "@/hooks/Uselivekitroom";
// import { DEFAULT_AVATAR, AVATAR_OPTIONS } from "@/components/avatar/Avatars";
// import { ChatPanel, type ChatMessage } from "@/components/avatar/ChatPanel";
// import type { Agent } from "@/types";

// interface ConversationViewProps {
//   agent: Agent & { avatar_id?: string };
//   roomName?: string;
//   userIdentity?: string;
// }

// export function ConversationView({
//   agent,
//   roomName,
//   userIdentity,
// }: ConversationViewProps) {
//   const _lk: any = useLiveKitRoom();
//   const {
//     videoRef,
//     state,
//     connect,
//     disconnect,
//     isMicEnabled,
//     toggleMic,
//     error,
//     hasVideo,
//     isAgentSpeaking,
//   } = _lk;
//   // `room` if the hook exposes it (optional — window.__lkRoom is the fallback)
//   const room = _lk.room;

//   const initialAvatar =
//     AVATAR_OPTIONS.find((a) => a.id === agent.avatar_id) ?? DEFAULT_AVATAR;
//   const [selectedAvatar] = useState(initialAvatar);
//   const connectionAttempted = useRef(false);

//   // ── Chat state ─────────────────────────────────────────────────────
//   const [chatOpen, setChatOpen] = useState(false);

//   // ── Room access with fallback ────────────────────────────────────────
//   // The chat needs the LiveKit Room instance. Preferred: the hook returns
//   // `room`. FALLBACK: add ONE line in the hook right after the Room is
//   // created (inside connect):   (window as any).__lkRoom = room;
//   // We pick it up here, so chat works even without changing the hook's return.
//   const getRoom = useCallback((): any => {
//     return (
//       (room as any) ??
//       (typeof window !== "undefined" ? (window as any).__lkRoom : undefined)
//     );
//   }, [room]);
//   const [messages, setMessages] = useState<ChatMessage[]>([]);

//   // Upsert a transcript segment (streams update the same segment id as the
//   // text firms up, then mark it final).
//   const upsertMessage = useCallback(
//     (id: string, from: "user" | "agent", text: string, final: boolean) => {
//       setMessages((prev) => {
//         const i = prev.findIndex((m) => m.id === id);
//         if (i === -1) return [...prev, { id, from, text, final }];
//         const next = [...prev];
//         next[i] = { ...next[i], text, final };
//         return next;
//       });
//       // Relay to the PARENT widget, which renders the chat panel.
//       try {
//         window.parent.postMessage(
//           { type: "VOICE_AGENT_TRANSCRIPT", id, from, text, final },
//           "*",
//         );
//       } catch {}
//     },
//     [],
//   );

//   // ── Connection Logic ──────────────────────────────────────────────
//   useEffect(() => {
//     if (!connectionAttempted.current) {
//       connectionAttempted.current = true;
//       connect(agent.id, roomName, userIdentity).catch((err: any) =>
//         console.error("Automated session token acquisition failed:", err),
//       );
//     }
//     return () => {
//       disconnect();
//     };
//   }, [agent.id, roomName, userIdentity, connect, disconnect]);

//   // ── Transcription listener: agent + user speech → chat messages ────
//   // Transcripts arrive via ONE of two paths depending on livekit versions:
//   //  A) text streams on topic "lk.transcription" (newer)
//   //  B) RoomEvent.TranscriptionReceived segments (older)
//   // Listen to BOTH; whichever fires wins. Debug logs show which path is live.
//   useEffect(() => {
//     const lkRoom = getRoom();
//     if (!lkRoom) {
//       console.warn(
//         "[chat] room not available yet (state=" +
//           state +
//           ") — " +
//           "expose `room` from useLiveKitRoom OR set window.__lkRoom = room inside the hook's connect()",
//       );
//       return;
//     }
//     console.log(
//       "[chat] registering transcript listeners (state=" + state + ")",
//     );

//     // Path A: text streams
//     const streamHandler = async (reader: any, participantInfo: any) => {
//       try {
//         const attrs: Record<string, string> = reader.info?.attributes ?? {};
//         console.log("[chat] text stream received", { attrs, participantInfo });
//         const segId =
//           attrs["lk.segment_id"] || `${Date.now()}-${Math.random()}`;
//         const transcribedTrack = attrs["lk.transcribed_track_id"];
//         let isUser = false;
//         if (transcribedTrack && lkRoom.localParticipant) {
//           const pubs = Array.from(
//             lkRoom.localParticipant.trackPublications?.values?.() ?? [],
//           ) as any[];
//           isUser = pubs.some((p) => p?.trackSid === transcribedTrack);
//         }
//         const final = attrs["lk.transcription_final"] === "true";
//         const text = await reader.readAll();
//         if (text && text.trim()) {
//           upsertMessage(segId, isUser ? "user" : "agent", text, final);
//         }
//       } catch (e) {
//         console.warn("[chat] transcription stream error", e);
//       }
//     };
//     try {
//       lkRoom.registerTextStreamHandler("lk.transcription", streamHandler);
//     } catch (e) {
//       console.warn("[chat] text stream handler unavailable:", e);
//     }

//     // Path B: legacy transcription events
//     const onTranscription = (segments: any[], participant: any) => {
//       console.log("[chat] TranscriptionReceived", { segments, participant });
//       const localIdentity = lkRoom.localParticipant?.identity;
//       for (const seg of segments ?? []) {
//         const isUser = participant?.identity === localIdentity;
//         if (seg?.text && seg.text.trim()) {
//           upsertMessage(
//             seg.id || `${Date.now()}-${Math.random()}`,
//             isUser ? "user" : "agent",
//             seg.text,
//             !!seg.final,
//           );
//         }
//       }
//     };
//     try {
//       lkRoom.on("transcriptionReceived", onTranscription);
//     } catch (e) {
//       console.warn("[chat] legacy transcription event unavailable:", e);
//     }

//     return () => {
//       try {
//         lkRoom.unregisterTextStreamHandler?.("lk.transcription");
//       } catch {}
//       try {
//         lkRoom.off?.("transcriptionReceived", onTranscription);
//       } catch {}
//     };
//     // `state` in deps: re-attempts registration as the connection progresses,
//     // so a room created mid-connect (window.__lkRoom) is picked up.
//   }, [getRoom, upsertMessage, state]);

//   // ── Send a typed message: appears in chat + the avatar answers it ──
//   const sendChat = useCallback(
//     async (text: string) => {
//       upsertMessage(`local-${Date.now()}`, "user", text, true);
//       try {
//         await getRoom()?.localParticipant?.sendText(text, { topic: "lk.chat" });
//       } catch (e) {
//         console.error("[chat] send failed", e);
//       }
//     },
//     [getRoom, upsertMessage],
//   );

//   const isConnecting = ["connecting", "connected", "agent_joining"].includes(
//     state,
//   );
//   const isSessionActive = state === "avatar_ready";

//   // ── Bridge: parent widget (widget.js) → iframe controls ──────────────
//   useEffect(() => {
//     function handleParentMessage(event: MessageEvent) {
//       const data = event.data;
//       if (!data || !data.type) return;

//       switch (data.type) {
//         case "VOICE_AGENT_MIC_TOGGLE": {
//           if (data.enabled !== isMicEnabled) {
//             toggleMic();
//           }
//           break;
//         }
//         case "VOICE_AGENT_SPEAKER_TOGGLE": {
//           document.querySelectorAll("audio").forEach((el) => {
//             (el as HTMLAudioElement).muted = !data.enabled;
//           });
//           break;
//         }
//         case "VOICE_AGENT_CAPTIONS_TOGGLE": {
//           // The widget's chat bubble button toggles the chat panel
//           setChatOpen((v) => !v);
//           break;
//         }
//         case "VOICE_AGENT_SEND_TEXT": {
//           const t = (data.text || "").trim();
//           const lkRoom = getRoom();
//           console.log("[chat] SEND_TEXT received", {
//             text: t,
//             hasRoom: !!lkRoom,
//           });
//           if (t && lkRoom?.localParticipant?.sendText) {
//             lkRoom.localParticipant
//               .sendText(t, { topic: "lk.chat" })
//               .then(() => console.log("[chat] sendText OK"))
//               .catch((e: any) => console.error("[chat] sendText failed", e));
//           } else if (t) {
//             console.error(
//               "[chat] cannot send: " +
//                 (!lkRoom
//                   ? "room unavailable (set window.__lkRoom in the hook)"
//                   : "localParticipant.sendText missing — livekit-client too old, upgrade to >=2.13"),
//             );
//           }
//           break;
//         }
//         case "VOICE_AGENT_DISCONNECT": {
//           disconnect();
//           break;
//         }
//       }
//     }

//     window.addEventListener("message", handleParentMessage);
//     return () => window.removeEventListener("message", handleParentMessage);
//   }, [isMicEnabled, toggleMic, disconnect, getRoom]);

//   // ── Report chat open/closed so the parent can widen the card ─────────
//   useEffect(() => {
//     window.parent.postMessage(
//       { type: "VOICE_AGENT_CHAT_STATE", open: chatOpen },
//       "*",
//     );
//   }, [chatOpen]);

//   // ── Report mic state back so the parent's icon stays in sync ──────────
//   useEffect(() => {
//     if (!isSessionActive) return;
//     window.parent.postMessage(
//       { type: "VOICE_AGENT_MIC_STATE", enabled: isMicEnabled },
//       "*",
//     );
//   }, [isMicEnabled, isSessionActive]);

//   // ── Tell the parent when the avatar is actually ready ─────────────────
//   useEffect(() => {
//     if (isSessionActive) {
//       window.parent.postMessage({ type: "VOICE_AGENT_READY" }, "*");
//     }
//   }, [isSessionActive]);

//   const waveformPatterns = [
//     ["20%", "60%", "30%", "80%", "20%"],
//     ["20%", "80%", "40%", "100%", "20%"],
//     ["20%", "50%", "90%", "40%", "20%"],
//     ["20%", "100%", "50%", "80%", "20%"],
//     ["20%", "70%", "30%", "60%", "20%"],
//   ];

//   return (
//     <div className="relative w-full h-full bg-[#11141a] text-white overflow-hidden select-none">
//       {/* ── Immersive Full-Screen Visual Core ─────────────────────────────── */}
//       <div
//         className="absolute inset-y-0 left-0 z-0 transition-all duration-300"
//         style={{ right: chatOpen ? 270 : 0 }}
//       >
//         {hasVideo && state === "avatar_ready" && (
//           <LiveAvatarRoom
//             videoRef={videoRef}
//             state={state}
//             avatar={selectedAvatar}
//             agentName={agent.name}
//             error={error}
//           />
//         )}

//         {(!hasVideo || state !== "avatar_ready") && (
//           <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
//             <motion.div
//               animate={{
//                 scale: isAgentSpeaking ? [1, 1.15, 1] : 1,
//                 opacity: isAgentSpeaking ? 0.25 : 0.05,
//               }}
//               transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
//               className="absolute w-72 h-72 bg-indigo-500/30 blur-3xl rounded-full pointer-events-none"
//             />
//             <div className="flex items-center gap-2 h-20 z-10">
//               {[0, 1, 2, 3, 4].map((i) => (
//                 <motion.div
//                   key={i}
//                   animate={{
//                     height: isAgentSpeaking ? waveformPatterns[i] : "12%",
//                   }}
//                   transition={{
//                     duration: 0.5 + i * 0.08,
//                     repeat: Infinity,
//                     ease: "easeInOut",
//                   }}
//                   className={`w-3 rounded-full transition-colors duration-300 ${
//                     isAgentSpeaking
//                       ? "bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]"
//                       : "bg-white/20"
//                   }`}
//                 />
//               ))}
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── Chat side panel ─────────────────────────────────────────────────── */}
//       <AnimatePresence>
//         {chatOpen && (
//           <ChatPanel
//             messages={messages}
//             onSend={sendChat}
//             onClose={() => setChatOpen(false)}
//           />
//         )}
//       </AnimatePresence>

//       {/* ── Status HUD Layer ────────────────────────────────────────────────── */}
//       <div className="absolute top-4 left-0 right-0 mx-auto text-center z-20 pointer-events-none">
//         <AnimatePresence mode="wait">
//           {isConnecting && (
//             <motion.div
//               initial={{ opacity: 0, y: -10 }}
//               animate={{ opacity: 1, y: 0 }}
//               exit={{ opacity: 0 }}
//               className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-white/80"
//             >
//               <RefreshCw size={12} className="animate-spin text-cyan-400" />
//               <span>
//                 {state === "agent_joining"
//                   ? "Avatar entering room..."
//                   : "Establishing WebRTC pipeline..."}
//               </span>
//             </motion.div>
//           )}
//         </AnimatePresence>
//       </div>

//       {/* ── Floating Overlay Controls ────────────────────────────────────────── */}
//       <div
//         className="absolute bottom-6 left-0 z-30 flex flex-col items-center gap-3 pointer-events-none transition-all duration-300"
//         style={{ right: chatOpen ? 270 : 0 }}
//       >
//         {hasVideo && state === "avatar_ready" && !isSessionActive && (
//           <motion.button
//             className="pointer-events-auto px-6 py-3 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-sm shadow-xl flex items-center gap-2"
//             onClick={() => {
//               videoRef.current?.play();
//             }}
//           >
//             Click to Start Video
//           </motion.button>
//         )}

//         {["idle", "disconnected", "error"].includes(state) && (
//           <motion.button
//             initial={{ opacity: 0, scale: 0.9 }}
//             animate={{ opacity: 1, scale: 1 }}
//             className="pointer-events-auto px-5 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-xs shadow-xl tracking-wide flex items-center gap-2 transition-colors"
//             onClick={() => connect(agent.id, roomName, userIdentity)}
//           >
//             <RefreshCw size={14} />
//             <span>Reconnect Session</span>
//           </motion.button>
//         )}

//         {isSessionActive && (
//           <motion.div
//             initial={{ opacity: 0, y: 15 }}
//             animate={{ opacity: 1, y: 0 }}
//             className="pointer-events-auto flex items-center gap-4 px-4 py-3 rounded-full bg-black/50 backdrop-blur-lg border border-white/10 shadow-2xl"
//           >
//             <button
//               onClick={toggleMic}
//               className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
//                 isMicEnabled
//                   ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
//                   : "bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30"
//               }`}
//             >
//               {isMicEnabled ? <Mic size={16} /> : <MicOff size={16} />}
//             </button>

//             <button
//               onClick={() => setChatOpen((v) => !v)}
//               className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
//                 chatOpen
//                   ? "bg-indigo-500/30 border-indigo-400/50 text-indigo-200"
//                   : "bg-white/10 border-white/20 text-white hover:bg-white/20"
//               }`}
//               title="Chat"
//             >
//               <MessageSquare size={16} />
//             </button>

//             <div className="w-px h-6 bg-white/10" />

//             <button
//               onClick={disconnect}
//               className="w-11 h-11 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 text-white transition-colors border border-red-500/20 shadow-lg"
//             >
//               <PhoneOff size={16} />
//             </button>
//           </motion.div>
//         )}
//       </div>
//     </div>
//   );
// }

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { LiveAvatarRoom } from "@/components/avatar/Liveavatarroom";
import { useLiveKitRoom, type LiveKitGrant } from "@/hooks/Uselivekitroom";
import { DEFAULT_AVATAR, AVATAR_OPTIONS } from "@/components/avatar/Avatars";
import type { Agent } from "@/types";

interface ConversationViewProps {
  /**
   * Only the id, name and avatar are read here, so the embedded widget can
   * pass the PUBLIC config (GET /api/widget/{id}/config) straight through
   * without inventing the owner-only fields of a full Agent.
   */
  agent: Pick<Agent, "id" | "name"> & {
    avatar_id?: string;
    musetalk_avatar_id?: string;
    language?: string;
  };
  roomName?: string;
  userIdentity?: string;
  /**
   * A room the caller was already admitted to (a hosted session link).
   * When set, the hook skips /api/livekit/join — that endpoint would open
   * a SECOND room, without this session's brief.
   */
  grant?: LiveKitGrant;
  /**
   * Render our own call controls (mic, speaker, chat, end call).
   *
   * Inside the embed widget the PARENT page (widget.js) draws those and
   * drives this view over postMessage, so they stay off by default. A page
   * that hosts this view directly — the hosted interview link — has no
   * parent widget and must set this, or the guest gets no controls at all.
   */
  standalone?: boolean;
  /** The guest's name for their own tile (standalone only). */
  guestName?: string;
}

export function ConversationView({
  agent,
  roomName,
  userIdentity,
  grant,
  standalone = false,
  guestName,
}: ConversationViewProps) {
  const _lk: any = useLiveKitRoom();
  const {
    videoRef,
    state,
    connect,
    disconnect,
    isMicEnabled,
    toggleMic,
    error,
    hasVideo,
    isAgentSpeaking,
  } = _lk;
  // `room` if the hook exposes it (optional — window.__lkRoom is the fallback)
  const room = _lk.room;

  const initialAvatar =
    AVATAR_OPTIONS.find((a) => a.id === agent.avatar_id) ?? DEFAULT_AVATAR;
  const [selectedAvatar] = useState(initialAvatar);
  const connectionAttempted = useRef(false);
  // Set when the agent ends the call itself, so the disconnect that follows is
  // not offered to the visitor as something to reconnect from.
  const [ended, setEnded] = useState(false);

  // ── Chat state ─────────────────────────────────────────────────────

  // ── Room access with fallback ────────────────────────────────────────
  // The chat needs the LiveKit Room instance. Preferred: the hook returns
  // `room`. FALLBACK: add ONE line in the hook right after the Room is
  // created (inside connect):   (window as any).__lkRoom = room;
  // We pick it up here, so chat works even without changing the hook's return.
  const getRoom = useCallback((): any => {
    return (
      (room as any) ??
      (typeof window !== "undefined" ? (window as any).__lkRoom : undefined)
    );
  }, [room]);
  interface _ChatMsg {
    id: string;
    from: "user" | "agent";
    text: string;
    final: boolean;
  }
  const [messages, setMessages] = useState<_ChatMsg[]>([]);

  // Upsert a transcript segment (streams update the same segment id as the
  // text firms up, then mark it final).
  const upsertMessage = useCallback(
    (id: string, from: "user" | "agent", text: string, final: boolean) => {
      setMessages((prev) => {
        const i = prev.findIndex((m) => m.id === id);
        if (i === -1) return [...prev, { id, from, text, final }];
        const next = [...prev];
        next[i] = { ...next[i], text, final };
        return next;
      });
      // Relay to the PARENT widget, which renders the chat panel.
      try {
        window.parent.postMessage(
          { type: "VOICE_AGENT_TRANSCRIPT", id, from, text, final },
          "*",
        );
      } catch {}
    },
    [],
  );

  // ── Connection Logic ──────────────────────────────────────────────
  useEffect(() => {
    if (!connectionAttempted.current) {
      connectionAttempted.current = true;
      connect(agent.id, roomName, userIdentity, grant).catch((err: any) =>
        console.error("Automated session token acquisition failed:", err),
      );
    }
    return () => {
      disconnect();
    };
  }, [agent.id, roomName, userIdentity, grant, connect, disconnect]);

  // ── Data channel: media cards + a deliberate end of session ────────
  // The worker publishes on two topics:
  //   "media"   — the item its show_media tool chose to put on screen
  //   "session" — {type:"session_end"} sent BEFORE the room is torn down
  // The chat panel and the end state both live in the PARENT widget, so relay
  // rather than render here.
  //
  // Reacting to session_end matters: the LiveKit disconnect follows about 1.5s
  // later, and without this the visitor sees a dropped connection instead of a
  // clean goodbye.
  useEffect(() => {
    const lkRoom = getRoom();
    if (!lkRoom?.on) return;

    const onData = (
      payload: Uint8Array,
      _participant?: unknown,
      _kind?: unknown,
      topic?: string,
    ) => {
      if (topic && topic !== "media" && topic !== "session") return;
      let parsed: {
        type?: string;
        reason?: string;
        media?: Record<string, unknown>;
      } | null = null;
      try {
        parsed = JSON.parse(new TextDecoder().decode(payload));
      } catch {
        return; // not ours — another feature's data message
      }
      if (!parsed) return;

      if (parsed.type === "session_end") {
        setEnded(true);
        try {
          window.parent.postMessage(
            {
              type: "VOICE_AGENT_SESSION_END",
              reason: parsed.reason || "completed",
            },
            "*",
          );
        } catch {}
        // Leave on our own terms. The parent has already been told, so the
        // teardown reads as the end of the conversation, not a failure.
        try {
          disconnect();
        } catch {}
        return;
      }

      if (parsed.type === "media" && parsed.media) {
        // Uploaded media come through as "/api/media/<id>/file", which is
        // relative to the API origin — not to the site hosting the widget. The
        // parent would resolve it against its own domain and show a broken tile.
        const media = {
          ...parsed.media,
          url: apiClient.absoluteUrl(String(parsed.media.url || "")),
        };
        try {
          window.parent.postMessage({ type: "VOICE_AGENT_MEDIA", media }, "*");
        } catch {}
      }
    };

    try {
      lkRoom.on("dataReceived", onData);
    } catch (e) {
      console.warn("[data] channel unavailable:", e);
    }
    return () => {
      try {
        lkRoom.off?.("dataReceived", onData);
      } catch {}
    };
  }, [getRoom, state, disconnect]);

  // ── Transcription listener: agent + user speech → chat messages ────
  // Transcripts arrive via ONE of two paths depending on livekit versions:
  //  A) text streams on topic "lk.transcription" (newer)
  //  B) RoomEvent.TranscriptionReceived segments (older)
  // Listen to BOTH; whichever fires wins. Debug logs show which path is live.
  // Which delivery path is live — lock to the FIRST one that delivers so the
  // same transcript arriving via both paths doesn't render twice.
  const transcriptPath = useRef<null | "stream" | "legacy">(null);

  useEffect(() => {
    const lkRoom = getRoom();
    if (!lkRoom) {
      console.warn(
        "[chat] room not available yet (state=" +
          state +
          ") — " +
          "expose `room` from useLiveKitRoom OR set window.__lkRoom = room inside the hook's connect()",
      );
      return;
    }
    console.log(
      "[chat] registering transcript listeners (state=" + state + ")",
    );

    // Path A: text streams
    const streamHandler = async (reader: any, participantInfo: any) => {
      try {
        const attrs: Record<string, string> = reader.info?.attributes ?? {};
        console.log("[chat] text stream received", { attrs, participantInfo });
        const segId =
          attrs["lk.segment_id"] || `${Date.now()}-${Math.random()}`;
        const transcribedTrack = attrs["lk.transcribed_track_id"];
        let isUser = false;
        if (transcribedTrack && lkRoom.localParticipant) {
          const pubs = Array.from(
            lkRoom.localParticipant.trackPublications?.values?.() ?? [],
          ) as any[];
          isUser = pubs.some((p) => p?.trackSid === transcribedTrack);
        }
        const final = attrs["lk.transcription_final"] === "true";
        const text = await reader.readAll();
        if (text && text.trim()) {
          if (transcriptPath.current === null)
            transcriptPath.current = "stream";
          if (transcriptPath.current !== "stream") return; // legacy path owns delivery
          upsertMessage(segId, isUser ? "user" : "agent", text, final);
        }
      } catch (e) {
        console.warn("[chat] transcription stream error", e);
      }
    };
    try {
      lkRoom.registerTextStreamHandler("lk.transcription", streamHandler);
    } catch (e) {
      console.warn("[chat] text stream handler unavailable:", e);
    }

    // Path B: legacy transcription events
    const onTranscription = (segments: any[], participant: any) => {
      console.log("[chat] TranscriptionReceived", { segments, participant });
      if (transcriptPath.current === "stream") return; // stream path owns delivery
      if (transcriptPath.current === null) transcriptPath.current = "legacy";
      const localIdentity = lkRoom.localParticipant?.identity;
      for (const seg of segments ?? []) {
        const isUser = participant?.identity === localIdentity;
        if (seg?.text && seg.text.trim()) {
          upsertMessage(
            seg.id || `${Date.now()}-${Math.random()}`,
            isUser ? "user" : "agent",
            seg.text,
            !!seg.final,
          );
        }
      }
    };
    try {
      lkRoom.on("transcriptionReceived", onTranscription);
    } catch (e) {
      console.warn("[chat] legacy transcription event unavailable:", e);
    }

    return () => {
      try {
        lkRoom.unregisterTextStreamHandler?.("lk.transcription");
      } catch {}
      try {
        lkRoom.off?.("transcriptionReceived", onTranscription);
      } catch {}
    };
    // `state` in deps: re-attempts registration as the connection progresses,
    // so a room created mid-connect (window.__lkRoom) is picked up.
  }, [getRoom, upsertMessage, state]);

  // ── Send a typed message: appears in chat + the avatar answers it ──
  const isConnecting = ["connecting", "connected", "agent_joining"].includes(
    state,
  );
  const isSessionActive = state === "avatar_ready";

  // ── Bridge: parent widget (widget.js) → iframe controls ──────────────
  useEffect(() => {
    function handleParentMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || !data.type) return;

      switch (data.type) {
        case "VOICE_AGENT_MIC_TOGGLE": {
          if (data.enabled !== isMicEnabled) {
            toggleMic();
          }
          break;
        }
        case "VOICE_AGENT_SPEAKER_TOGGLE": {
          document.querySelectorAll("audio").forEach((el) => {
            (el as HTMLAudioElement).muted = !data.enabled;
          });
          break;
        }
        case "VOICE_AGENT_SEND_TEXT": {
          const t = (data.text || "").trim();
          const lkRoom = getRoom();
          console.log("[chat] SEND_TEXT received", {
            text: t,
            hasRoom: !!lkRoom,
          });
          if (t && lkRoom?.localParticipant?.sendText) {
            lkRoom.localParticipant
              .sendText(t, { topic: "lk.chat" })
              .then(() => console.log("[chat] sendText OK"))
              .catch((e: any) => console.error("[chat] sendText failed", e));
          } else if (t) {
            console.error(
              "[chat] cannot send: " +
                (!lkRoom
                  ? "room unavailable (set window.__lkRoom in the hook)"
                  : "localParticipant.sendText missing — livekit-client too old, upgrade to >=2.13"),
            );
          }
          break;
        }
        case "VOICE_AGENT_DISCONNECT": {
          disconnect();
          break;
        }
      }
    }

    window.addEventListener("message", handleParentMessage);
    return () => window.removeEventListener("message", handleParentMessage);
  }, [isMicEnabled, toggleMic, disconnect, getRoom]);

  // ── Report mic state back so the parent's icon stays in sync ──────────
  useEffect(() => {
    if (!isSessionActive) return;
    window.parent.postMessage(
      { type: "VOICE_AGENT_MIC_STATE", enabled: isMicEnabled },
      "*",
    );
  }, [isMicEnabled, isSessionActive]);

  // ── Tell the parent when the avatar is actually ready ─────────────────
  useEffect(() => {
    if (isSessionActive) {
      window.parent.postMessage({ type: "VOICE_AGENT_READY" }, "*");
    }
  }, [isSessionActive]);

  // ── Standalone controls (hosted page only; the widget draws its own) ──
  const [speakerOn, setSpeakerOn] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [seenCount, setSeenCount] = useState(0);
  const [draft, setDraft] = useState("");
  const [audioBlocked, setAudioBlocked] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Every element playing the agent's audio. The hook attaches remote audio
  // more than once, and not every element is in the DOM, so collect them from
  // the tracks themselves as well as from the document.
  const agentAudioElements = useCallback((): HTMLMediaElement[] => {
    const els = new Set<HTMLMediaElement>();
    document.querySelectorAll("audio").forEach((el) => els.add(el));
    type AudioPub = { track?: { attachedElements?: HTMLMediaElement[] } };
    type Remote = { audioTrackPublications?: Map<string, AudioPub> };
    const lkRoom = getRoom() as
      | { remoteParticipants?: Map<string, Remote> }
      | undefined;
    lkRoom?.remoteParticipants?.forEach((p) =>
      p.audioTrackPublications?.forEach((pub) =>
        pub.track?.attachedElements?.forEach((el) => els.add(el)),
      ),
    );
    return [...els];
  }, [getRoom]);

  // Keep the speaker setting applied as tracks (re)subscribe.
  useEffect(() => {
    if (!standalone) return;
    agentAudioElements().forEach((el) => {
      el.muted = !speakerOn;
    });
  }, [standalone, speakerOn, state, hasVideo, agentAudioElements]);

  // Browsers refuse to autoplay sound that wasn't started by a tap. LiveKit
  // reports it; offer a button instead of leaving the guest with a silent avatar.
  useEffect(() => {
    if (!standalone) return;
    const lkRoom = getRoom();
    if (!lkRoom?.on) return;
    const onPlayback = () => setAudioBlocked(lkRoom.canPlaybackAudio === false);
    lkRoom.on("audioPlaybackChanged", onPlayback);
    return () => {
      lkRoom.off?.("audioPlaybackChanged", onPlayback);
    };
  }, [standalone, getRoom, state]);

  const enableSound = useCallback(async () => {
    try {
      await getRoom()?.startAudio?.();
    } catch {}
    agentAudioElements().forEach((el) => {
      el.play?.().catch(() => {});
    });
    setAudioBlocked(false);
  }, [getRoom, agentAudioElements]);

  // Typed messages go to the agent on lk.chat, the same topic the widget uses.
  // Typed text is never transcribed back, so add it to the log ourselves.
  const sendTyped = useCallback(async () => {
    const t = draft.trim();
    if (!t) return;
    const lkRoom = getRoom();
    if (!lkRoom?.localParticipant?.sendText) return;
    setDraft("");
    upsertMessage(`typed-${Date.now()}`, "user", t, true);
    try {
      await lkRoom.localParticipant.sendText(t, { topic: "lk.chat" });
    } catch (e) {
      console.error("[chat] sendText failed", e);
    }
  }, [draft, getRoom, upsertMessage]);

  const toggleChat = () => {
    setSeenCount(messages.length);
    setChatOpen((o) => !o);
  };
  const unread = !chatOpen && messages.length > seenCount;

  // Follow the conversation while the panel is open.
  useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ block: "end" });
  }, [chatOpen, messages]);

  const endCall = () => {
    setEnded(true);
    disconnect();
  };

  // Who is talking right now, for the speaking ring on the guest's tile.
  // (The agent side comes from the hook as isAgentSpeaking.)
  const [userSpeaking, setUserSpeaking] = useState(false);
  useEffect(() => {
    if (!standalone) return;
    const lkRoom = getRoom();
    if (!lkRoom?.on) return;
    const onSpeakers = (speakers: { identity?: string }[]) => {
      const me = lkRoom.localParticipant?.identity;
      setUserSpeaking(!!me && speakers.some((p) => p.identity === me));
    };
    lkRoom.on("activeSpeakersChanged", onSpeakers);
    return () => {
      lkRoom.off?.("activeSpeakersChanged", onSpeakers);
    };
  }, [standalone, getRoom, state]);

  // Wall clock for the bottom-left corner, like a meeting.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!standalone) return;
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, [standalone]);

  const waveformPatterns = [
    ["20%", "60%", "30%", "80%", "20%"],
    ["20%", "80%", "40%", "100%", "20%"],
    ["20%", "50%", "90%", "40%", "20%"],
    ["20%", "100%", "50%", "80%", "20%"],
    ["20%", "70%", "30%", "60%", "20%"],
  ];

  // ── Hosted page: a meeting-style screen ─────────────────────────────────
  // Two tiles side by side (agent | guest), a ring on whoever is speaking,
  // and every control centred in the bottom bar.
  if (standalone) {
    const disconnected =
      !ended && ["idle", "disconnected", "error"].includes(state);
    const you = guestName?.trim() || "You";
    const clock = now.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    return (
      <div className="relative w-full h-full flex flex-col bg-[#202124] text-white overflow-hidden select-none">
        {/* Stage */}
        <div className="flex-1 min-h-0 flex gap-4! p-4! pb-2!">
          <div className="relative flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-4! content-center">
            {/* Agent tile */}
            <Tile
              name={agent.name}
              speaking={isAgentSpeaking && !ended}
              badge={
                isAgentSpeaking ? (
                  <SpeakingBars />
                ) : null
              }
            >
              {hasVideo && state === "avatar_ready" ? (
                <LiveAvatarRoom
                  videoRef={videoRef}
                  state={state}
                  avatar={selectedAvatar}
                  agentName={agent.name}
                  error={error}
                />
              ) : (
                <Initial
                  name={agent.name}
                  tone="bg-[#5f6368]"
                  caption={
                    isConnecting
                      ? state === "agent_joining"
                        ? `${agent.name} is joining…`
                        : "Connecting…"
                      : undefined
                  }
                />
              )}
            </Tile>

            {/* Guest tile */}
            <Tile
              name={`${you}${guestName?.trim() ? " (You)" : ""}`}
              speaking={userSpeaking && isMicEnabled && !ended}
              badge={
                !isMicEnabled ? (
                  <span className="w-7! h-7! grid place-items-center rounded-full bg-black/50">
                    <MicOff size={14} />
                  </span>
                ) : userSpeaking ? (
                  <SpeakingBars />
                ) : null
              }
            >
              <Initial name={you} tone="bg-[#1a73e8]" />
            </Tile>

            {/* Overlays on the stage */}
            {(audioBlocked || disconnected) && (
              <div className="absolute inset-x-0 top-2! flex justify-center z-10">
                {audioBlocked && !disconnected ? (
                  <button
                    onClick={enableSound}
                    className="inline-flex items-center gap-2! px-5! py-2.5! rounded-full bg-white text-[#202124] font-semibold text-sm shadow-xl"
                  >
                    <Volume2 size={16} /> Tap to turn on sound
                  </button>
                ) : (
                  <button
                    // The grant goes back in so this rejoins the same room.
                    onClick={() =>
                      connect(agent.id, roomName, userIdentity, grant)
                    }
                    className="inline-flex items-center gap-2! px-5! py-2.5! rounded-full bg-[#8ab4f8] text-[#202124] font-semibold text-sm shadow-xl"
                  >
                    <RefreshCw size={15} /> Reconnect
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Chat side panel (overlays the stage on small screens) */}
          {chatOpen && !ended && (
            <div className="absolute md:static inset-x-3! top-3! bottom-24! md:inset-auto z-20 md:w-[360px]! md:shrink-0 flex flex-col rounded-2xl bg-white text-[#202124] shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between pl-5! pr-2! py-3!">
                <span className="text-[15px] font-semibold">
                  In-call messages
                </span>
                <button
                  onClick={toggleChat}
                  aria-label="Close chat"
                  className="w-9! h-9! grid place-items-center rounded-full text-[#5f6368] hover:bg-black/5"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5! py-2! space-y-3!">
                {messages.length === 0 ? (
                  <p className="text-[13px] text-[#5f6368] text-center mt-6!">
                    What you and {agent.name} say will appear here. You can
                    also type below.
                  </p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={m.final ? "" : "opacity-60"}>
                      <p className="text-[12px] font-semibold text-[#3c4043]">
                        {m.from === "user" ? "You" : agent.name}
                      </p>
                      <p className="text-[14px] leading-snug text-[#202124] mt-0.5!">
                        {m.text}
                      </p>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendTyped();
                }}
                className="flex items-center gap-2! p-3!"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    isSessionActive ? "Send a message" : "Connecting…"
                  }
                  disabled={!isSessionActive}
                  maxLength={1000}
                  className="flex-1 min-w-0 bg-[#f1f3f4] rounded-full px-4! py-2.5! text-sm text-[#202124] placeholder:text-[#5f6368] outline-none focus:ring-2 focus:ring-[#1a73e8]/50 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!isSessionActive || !draft.trim()}
                  aria-label="Send message"
                  className="w-10! h-10! shrink-0 grid place-items-center rounded-full text-[#1a73e8] hover:bg-[#1a73e8]/10 disabled:text-[#9aa0a6] disabled:hover:bg-transparent"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom bar: time + name on the left, every control in the middle */}
        <div className="shrink-0 h-20! grid grid-cols-[1fr_auto_1fr] items-center px-4! gap-3!">
          <div className="hidden sm:flex items-center gap-3! min-w-0 text-[15px]">
            <span>{clock}</span>
            <span className="text-white/40">|</span>
            <span className="truncate">{agent.name}</span>
          </div>

          <div className="col-start-2 flex items-center gap-3!">
            <CallButton
              label={isMicEnabled ? "Turn off microphone" : "Turn on microphone"}
              tone={isMicEnabled ? "neutral" : "off"}
              disabled={ended || (!isSessionActive && !isMicEnabled)}
              onClick={() => toggleMic()}
            >
              {isMicEnabled ? <Mic size={20} /> : <MicOff size={20} />}
            </CallButton>
            <CallButton
              label={speakerOn ? "Mute sound" : "Turn on sound"}
              tone={speakerOn ? "neutral" : "off"}
              disabled={ended}
              onClick={() => setSpeakerOn((s) => !s)}
            >
              {speakerOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </CallButton>
            <CallButton
              label={chatOpen ? "Close chat" : "Chat with everyone"}
              tone={chatOpen ? "active" : "neutral"}
              disabled={ended}
              dot={unread}
              onClick={toggleChat}
            >
              <MessageSquare size={20} />
            </CallButton>
            <button
              onClick={endCall}
              disabled={ended}
              aria-label="Leave call"
              title="Leave call"
              className="w-14! h-12! grid place-items-center rounded-full bg-[#ea4335] hover:bg-[#d93025] text-white transition-colors disabled:opacity-40"
            >
              <PhoneOff size={20} />
            </button>
          </div>
        </div>

        {/* The call is over */}
        {ended && (
          <div className="absolute inset-0 z-50 grid place-items-center bg-[#202124]/95 p-6!">
            <div className="text-center max-w-sm!">
              <div className="w-14! h-14! mx-auto! mb-4! grid place-items-center rounded-full bg-white/10">
                <PhoneOff size={22} />
              </div>
              <h2 className="text-xl font-medium">You left the session</h2>
              <p className="text-sm text-white/60 mt-2!">
                Thank you for your time. You can close this tab now.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#11141a] text-white overflow-hidden select-none">
      {/* ── Immersive Full-Screen Visual Core ─────────────────────────────── */}
      <div
        className="absolute inset-y-0 left-0 z-0 transition-all duration-300"
        style={{ right: 0 }}
      >
        {hasVideo && state === "avatar_ready" && (
          <LiveAvatarRoom
            videoRef={videoRef}
            state={state}
            avatar={selectedAvatar}
            agentName={agent.name}
            error={error}
          />
        )}

        {(!hasVideo || state !== "avatar_ready") && (
          <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950">
            <motion.div
              animate={{
                scale: isAgentSpeaking ? [1, 1.15, 1] : 1,
                opacity: isAgentSpeaking ? 0.25 : 0.05,
              }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute w-72 h-72 bg-indigo-500/30 blur-3xl rounded-full pointer-events-none"
            />
            <div className="flex items-center gap-2 h-20 z-10">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div
                  key={i}
                  animate={{
                    height: isAgentSpeaking ? waveformPatterns[i] : "12%",
                  }}
                  transition={{
                    duration: 0.5 + i * 0.08,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className={`w-3 rounded-full transition-colors duration-300 ${
                    isAgentSpeaking
                      ? "bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]"
                      : "bg-white/20"
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Chat UI is rendered by the PARENT widget; this iframe only relays
          transcripts up and forwards typed text into the room. */}

      {/* ── Status HUD Layer ────────────────────────────────────────────────── */}
      <div className="absolute top-4 left-0 right-0 mx-auto text-center z-20 pointer-events-none">
        <AnimatePresence mode="wait">
          {isConnecting && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-white/80"
            >
              <RefreshCw size={12} className="animate-spin text-cyan-400" />
              <span>
                {state === "agent_joining"
                  ? "Avatar entering room..."
                  : "Establishing WebRTC pipeline..."}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Floating Overlay Controls ────────────────────────────────────────── */}
      <div
        className="absolute bottom-6 left-0 z-30 flex flex-col items-center gap-3 pointer-events-none transition-all duration-300"
        style={{ right: 0 }}
      >
        {hasVideo && state === "avatar_ready" && !isSessionActive && (
          <motion.button
            className="pointer-events-auto px-6 py-3 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-sm shadow-xl flex items-center gap-2"
            onClick={() => {
              videoRef.current?.play();
            }}
          >
            Click to Start Video
          </motion.button>
        )}

        {!ended && ["idle", "disconnected", "error"].includes(state) && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="pointer-events-auto px-5 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-600 font-medium text-xs shadow-xl tracking-wide flex items-center gap-2 transition-colors"
            // The grant goes back in too: without it this falls through
            // to /api/livekit/join, which for a hosted session has no
            // agent to dispatch and would strand the guest.
            onClick={() => connect(agent.id, roomName, userIdentity, grant)}
          >
            <RefreshCw size={14} />
            <span>Reconnect Session</span>
          </motion.button>
        )}

        {/* NOTE: no internal control dock in the widget — the PARENT renders
            mic / speaker / chat / end-call, and a dock here duplicated them.
            The hosted page (standalone) draws its own meeting layout above. */}
      </div>
    </div>
  );
}

// ── Meeting-layout pieces (standalone / hosted page) ─────────────────────────

/** A participant tile; a blue ring marks whoever is speaking. */
function Tile({
  name,
  speaking,
  badge,
  children,
}: {
  name: string;
  speaking: boolean;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative w-full aspect-video max-h-full rounded-xl overflow-hidden bg-[#3c4043] transition-shadow duration-150 ${
        speaking
          ? "shadow-[0_0_0_3px_#8ab4f8,0_0_24px_rgba(138,180,248,0.35)]"
          : "shadow-none"
      }`}
    >
      <div className="absolute inset-0">{children}</div>
      {badge && <div className="absolute top-3! right-3!">{badge}</div>}
      <span className="absolute bottom-3! left-3! max-w-[80%]! truncate text-[13px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
        {name}
      </span>
    </div>
  );
}

/** The round initial shown when a participant has no video. */
function Initial({
  name,
  tone,
  caption,
}: {
  name: string;
  tone: string;
  caption?: string;
}) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3!">
      <div
        className={`w-[22%]! max-w-28! min-w-16! aspect-square rounded-full grid place-items-center text-white text-[clamp(1.5rem,4vw,3rem)] font-medium ${tone}`}
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </div>
      {caption && <p className="text-sm text-white/70">{caption}</p>}
    </div>
  );
}

/** Three bouncing bars, the "this person is talking" badge. */
function SpeakingBars() {
  return (
    <span className="w-7! h-7! flex items-center justify-center gap-[3px]! rounded-full bg-[#1a73e8]">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[3px]! rounded-full bg-white"
          animate={{ height: ["4px", "12px", "4px"] }}
          transition={{
            duration: 0.6,
            repeat: Infinity,
            delay: i * 0.15,
            ease: "easeInOut",
          }}
        />
      ))}
    </span>
  );
}

/** A round bottom-bar control. "off" is the red muted state, as in a meeting. */
function CallButton({
  label,
  tone,
  disabled,
  dot,
  onClick,
  children,
}: {
  label: string;
  tone: "neutral" | "off" | "active";
  disabled?: boolean;
  dot?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "bg-[#3c4043] hover:bg-[#4a4e51] text-white",
    off: "bg-[#ea4335] hover:bg-[#d93025] text-white",
    active: "bg-[#8ab4f8] hover:bg-[#aecbfa] text-[#202124]",
  } as const;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`relative w-12! h-12! grid place-items-center rounded-full transition-colors disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
      {dot && (
        <span className="absolute top-1.5! right-1.5! w-2.5! h-2.5! rounded-full bg-[#8ab4f8] ring-2 ring-[#202124]" />
      )}
    </button>
  );
}
