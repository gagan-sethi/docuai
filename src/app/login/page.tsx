"use client";

import { useState, useEffect, Suspense } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthLayout from "@/components/auth/AuthLayout";
import BrandLogo from "@/components/BrandLogo";
import { apiFetch, apiUrl, establishSession } from "@/lib/api";
// import { GoogleLogin } from "@react-oauth/google";
import { useGoogleLogin } from "@react-oauth/google";

const hasGoogleClientId = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
);

function GoogleSignInButton({
  isLoading,
  setIsLoading,
  setError,
  onChallenge,
}: {
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  setError: (message: string) => void;
  onChallenge: (challenge: string) => void;
}) {
  const router = useRouter();
  const googleLogin = useGoogleLogin({
    flow: "auth-code",

    onSuccess: async (codeResponse) => {
      try {
        setIsLoading(true);
        setError("");

        const res = await apiFetch(apiUrl("/api/auth/google-login"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            code: codeResponse.code,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Google login failed");
          setIsLoading(false);
          return;
        }

        if (data.require2FA) {
          onChallenge(data.challenge);
          setIsLoading(false);
          return;
        }

        await establishSession(data.token);
        router.push("/dashboard");
      } catch {
        setError("Google login failed");
        setIsLoading(false);
      }
    },

    onError: () => {
      setError("Google Sign-In failed");
    },
  });

  return (
    <button
      onClick={() => googleLogin()}
      disabled={isLoading}
      className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 hover:border-slate-300 transition-all"
    >
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          fill="#EA4335"
        />
      </svg>
      Sign in with Google
    </button>
  );
}

/** Second step for accounts with two-factor login. */
function CodeStep({
  challenge,
  onSignedIn,
  onRestart,
}: {
  challenge: string;
  onSignedIn: () => void;
  onRestart: (message: string) => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("We emailed you a 6-digit code. It works for 10 minutes.");

  const call = async (path: string, body: object): Promise<{ token?: string; message?: string } | null> => {
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch(apiUrl(path), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge, ...body }),
      });
      const data = await res.json();
      if (res.ok) return data;
      if (data.code === "CHALLENGE_EXPIRED") onRestart(data.error);
      else setError(data.error || "Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
    return null;
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    const data = await call("/api/auth/login/verify", { code });
    if (!data) return;
    setBusy(true);
    await establishSession(data.token);
    onSignedIn();
  };

  const resend = async () => {
    const data = await call("/api/auth/login/resend", {});
    if (data) {
      setCode("");
      setNotice(data.message || "We sent a new code.");
    }
  };

  return (
    <form onSubmit={verify} className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Enter your code</h1>
        <p className="mt-2 text-sm text-muted" role="status">{notice}</p>
      </div>
      {error && (
        <div role="alert" className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}
      <label className="block text-sm font-medium text-slate-700">
        6-digit code
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="mt-1.5 w-full px-4 py-3 text-lg tracking-[0.4em] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      </label>
      <button
        type="submit"
        disabled={busy || code.length !== 6}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {busy ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : "Log in"}
      </button>
      <div className="flex justify-between text-sm">
        <button type="button" onClick={resend} disabled={busy} className="font-medium text-primary disabled:opacity-50">
          Send a new code
        </button>
        <button type="button" onClick={() => onRestart("")} disabled={busy} className="text-slate-500">
          Back to login
        </button>
      </div>
    </form>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const verificationStatus = searchParams.get("verified");
  const verificationMessage = searchParams.get("message") || "";
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);
  /** Set once the password is accepted and a code has been emailed. */
  const [challenge, setChallenge] = useState<string | null>(null);
  const [error, setError] = useState(
    verificationStatus === "error" ? verificationMessage : "",
  );
  const [successMessage] = useState(
    verificationStatus === "success" ? verificationMessage : "",
  );
  const [checkingSession, setCheckingSession] = useState(true);

  /**
   * S-07: a signed-in visitor was shown the login form again. Send them to
   * the dashboard instead, and hold the form back until we know.
   */
  useEffect(() => {
    let cancelled = false;
    apiFetch(apiUrl("/api/auth/me"), { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.user) {
          router.replace("/dashboard");
          return;
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (!cancelled) setCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await apiFetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          rememberMe,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login failed");
        setIsLoading(false);
        return;
      }

      if (data.require2FA) {
        setChallenge(data.challenge);
        setIsLoading(false);
        return;
      }

      await establishSession(data.token);

      // Redirect to dashboard on success
      router.push("/dashboard");
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <AuthLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AuthLayout>
    );
  }

  if (challenge) {
    return (
      <AuthLayout>
        <CodeStep
          challenge={challenge}
          onSignedIn={() => router.push("/dashboard")}
          onRestart={(message) => {
            setChallenge(null);
            setForm((prev) => ({ ...prev, password: "" }));
            setError(message);
          }}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2.5 mb-10">
          <BrandLogo
            priority
            className="h-11 w-[176px]"
            imageClassName="h-full w-full"
          />
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-muted">
            Log in to your account to continue processing documents
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Success message */}
          {successMessage && (
            <div className="flex items-center gap-2 p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              {successMessage}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                placeholder="name@company.com"
                className="w-full pl-11 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary hover:text-primary-dark transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                placeholder="Enter your password"
                className="w-full pl-11 pr-11 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="w-4.5 h-4.5" />
                ) : (
                  <Eye className="w-4.5 h-4.5" />
                )}
              </button>
            </div>
          </div>

          {/* Remember me */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              role="checkbox"
              aria-checked={rememberMe}
              onClick={() => setRememberMe(!rememberMe)}
              className="-m-2.5 flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-slate-50"
            >
              <span
                className={`flex h-4.5 w-4.5 items-center justify-center rounded border-2 transition-all ${
                  rememberMe
                    ? "bg-primary border-primary"
                    : "border-slate-300 hover:border-primary/50"
                }`}
              >
                {rememberMe && (
                  <svg
                    className="h-3 w-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </span>
            </button>
            <label
              className="text-sm text-slate-600 cursor-pointer select-none"
              onClick={() => setRememberMe(!rememberMe)}
            >
              Keep me signed in for 7 days
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="btn-shine group w-full flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {isLoading ? (
              <Loader2 className="w-4.5 h-4.5 animate-spin" />
            ) : (
              <>
                Log in
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        {hasGoogleClientId && (
          <>
            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-3 bg-white text-xs text-slate-400 uppercase tracking-wider">
                  Or
                </span>
              </div>
            </div>

            {/* Social Logins */}
            <div className="grid grid-cols-1 gap-3">
              <GoogleSignInButton
                isLoading={isLoading}
                setIsLoading={setIsLoading}
                setError={setError}
                onChallenge={setChallenge}
              />
            </div>
          </>
        )}

        {/* Footer */}
        <p className="mt-8 text-center text-sm text-muted">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-primary hover:text-primary-dark transition-colors"
          >
            Sign up for free
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
}

function LoginPageFallback() {
  return (
    <AuthLayout>
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
