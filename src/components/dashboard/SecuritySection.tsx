"use client";

/** Two-factor login and signed-in devices, on the Settings page (R3-18). */

import { useCallback, useEffect, useState } from "react";
import { Loader2, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { apiFetch, apiUrl, handleUnauthorized } from "@/lib/api";

type Notify = { onDone: (message: string) => void; onError: (message: string) => void };

const button =
  "inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm hover:bg-slate-50 disabled:opacity-50 transition";
const input =
  "w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

async function send(path: string, method: string, body?: object) {
  const res = await apiFetch(apiUrl(path), {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (await handleUnauthorized(res)) throw new Error("Please sign in again.");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Something went wrong. Please try again.");
  return data;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

export function TwoFactorControls({
  enabled,
  email,
  onChange,
  onDone,
  onError,
}: { enabled: boolean; email?: string; onChange: (enabled: boolean) => void } & Notify) {
  const [step, setStep] = useState<"idle" | "password" | "code">("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setStep("idle");
    setPassword("");
    setCode("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (step === "password") {
        await send("/api/user/two-factor/code", "POST", { password });
        setPassword("");
        setStep("code");
      } else {
        const data = await send("/api/user/two-factor", "POST", { enabled: !enabled, code });
        onChange(Boolean(data.twoFactorEnabled));
        onDone(`Two-factor login is ${data.twoFactorEnabled ? "on" : "off"}`);
        reset();
      }
    } catch (error) {
      onError(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-500 max-w-md">
          Two-factor login is <strong className="text-slate-700">{enabled ? "on" : "off"}</strong>.{" "}
          {enabled
            ? "We email you a code each time you sign in."
            : "Turn it on and we will email you a code each time you sign in, so a stolen password is not enough."}
        </p>
        {step === "idle" && (
          <button type="button" onClick={() => setStep("password")} className={button}>
            <ShieldCheck className="w-3.5 h-3.5" /> Turn {enabled ? "off" : "on"}
          </button>
        )}
      </div>

      {step !== "idle" && (
        <form onSubmit={submit} className="mt-4 max-w-sm space-y-3">
          {step === "password" ? (
            <label className="block text-xs font-medium text-slate-700">
              Your password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${input} mt-1`}
              />
              <span className="mt-1 block font-normal text-slate-500">Leave blank if you sign in with Google only.</span>
            </label>
          ) : (
            <label className="block text-xs font-medium text-slate-700">
              Code sent to {email || "your email"}
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className={`${input} mt-1 tracking-[0.3em]`}
              />
            </label>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={busy || (step === "code" && code.length !== 6)} className={button}>
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {step === "password" ? "Email me a code" : `Turn ${enabled ? "off" : "on"}`}
            </button>
            <button type="button" onClick={reset} disabled={busy} className="px-3 py-2 text-xs text-slate-500 hover:text-slate-700">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

interface DeviceSession {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}

/** "Chrome on Windows". Order matters: Edge also says Chrome, Chrome also says Safari. */
export function describeDevice(userAgent: string): string {
  const browser = [["Edg", "Edge"], ["OPR", "Opera"], ["Firefox", "Firefox"], ["FxiOS", "Firefox"], ["CriOS", "Chrome"], ["Chrome", "Chrome"], ["Safari", "Safari"]].find(([key]) => userAgent.includes(key))?.[1];
  const system = [["iPhone", "iPhone"], ["iPad", "iPad"], ["Android", "Android"], ["Windows", "Windows"], ["Mac OS", "Mac"], ["Linux", "Linux"]].find(([key]) => userAgent.includes(key))?.[1];
  if (!browser && !system) return "Unknown device";
  return [browser || "Browser", system && `on ${system}`].filter(Boolean).join(" ");
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function SessionList({ onDone, onError }: Notify) {
  const [sessions, setSessions] = useState<DeviceSession[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await send("/api/user/sessions", "GET");
      setSessions(data.sessions || []);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const end = async (id: string) => {
    setBusy(id);
    try {
      await send(`/api/user/sessions/${id}`, "DELETE");
      onDone(id === "others" ? "Signed out of all other devices" : "Device signed out");
      await load();
    } catch (error) {
      onError(messageOf(error));
    } finally {
      setBusy(null);
    }
  };

  if (failed) {
    return (
      <p className="text-xs text-slate-500">
        We could not load your devices. <button type="button" onClick={load} className="font-semibold text-primary">Try again</button>
      </p>
    );
  }
  if (!sessions) return <Loader2 className="w-4 h-4 animate-spin text-slate-400" />;

  return (
    <div>
      <ul className="divide-y divide-slate-100">
        {sessions.map((session) => (
          <li key={session.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
            <div className="flex min-w-0 items-center gap-3">
              <MonitorSmartphone className="h-4 w-4 flex-shrink-0 text-slate-400" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800">
                  {describeDevice(session.userAgent)}
                  {session.current && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">This device</span>}
                </p>
                <p className="text-xs text-slate-500 break-words">
                  Last active {when(session.lastSeenAt)}{session.ip ? ` · ${session.ip}` : ""}
                </p>
              </div>
            </div>
            {!session.current && (
              <button type="button" onClick={() => end(session.id)} disabled={busy !== null} className={button}>
                {busy === session.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Sign out
              </button>
            )}
          </li>
        ))}
      </ul>
      {sessions.length === 0 && <p className="text-xs text-slate-500">Your devices appear here from your next sign-in.</p>}
      {sessions.some((s) => !s.current) && (
        <button type="button" onClick={() => end("others")} disabled={busy !== null} className={`${button} mt-3`}>
          {busy === "others" && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Sign out of all other devices
        </button>
      )}
    </div>
  );
}
