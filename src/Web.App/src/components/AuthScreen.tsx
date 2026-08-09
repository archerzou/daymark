import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, LoaderCircle, Sparkles } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { createSession } from "../lib/auth";
import type { Session } from "../types";
import { Brand } from "./Brand";

export function AuthScreen({ onAuthenticated }: { onAuthenticated: (session: Session) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });

  function switchMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "register") await api.register(form);
      const tokens = await api.login(form.email, form.password);
      onAuthenticated(createSession(tokens, mode === "register" ? {
        firstName: form.firstName,
        lastName: form.lastName,
      } : undefined));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Something unexpected happened.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper p-3 sm:p-5">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] min-w-0 max-w-[1440px] overflow-hidden rounded-[28px] bg-white shadow-[0_24px_70px_rgba(26,44,38,.12)] sm:min-h-[calc(100vh-2.5rem)] sm:rounded-[36px] lg:grid-cols-[1.08fr_.92fr]">
        <section className="auth-art relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
          <div className="relative z-10"><Brand /></div>
          <div className="relative z-10 my-auto max-w-xl py-16">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-semibold uppercase tracking-[.15em] text-mint">
              <Sparkles size={14} /> A calmer way to get things done
            </div>
            <h1 className="text-balance text-[clamp(3.2rem,5vw,5.6rem)] font-semibold leading-[.95] tracking-[-.065em]">
              Make space for what <span className="text-coral">matters.</span>
            </h1>
            <p className="mt-7 max-w-md text-lg leading-8 text-white/58">
              Clear the noise, find your rhythm, and turn small intentions into meaningful momentum.
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-4 border-t border-white/10 pt-7">
            <div className="flex -space-x-2">
              {["ML", "AK", "JP"].map((initials, index) => (
                <span key={initials} className="grid size-9 place-items-center rounded-full border-2 border-ink text-[10px] font-bold text-ink" style={{ background: ["#f1b79b", "#a6d5c7", "#f0d78d"][index] }}>{initials}</span>
              ))}
            </div>
            <p className="text-sm text-white/52"><span className="font-semibold text-white">Join focused people</span><br />building better days.</p>
          </div>
        </section>

        <section className="flex min-w-0 items-center justify-center overflow-hidden px-5 py-10 sm:px-12 lg:px-16 xl:px-24">
          <div className="min-w-0 w-full max-w-md">
            <div className="mb-12 text-ink lg:hidden"><Brand /></div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-forest">{mode === "login" ? "Welcome back" : "Start your daymark"}</p>
            <h2 className="text-balance text-4xl font-semibold tracking-[-.045em] text-ink sm:text-[2.75rem]">{mode === "login" ? "Pick up where you left off." : "Create room to focus."}</h2>
            <p className="mt-3 text-[15px] leading-6 text-muted">{mode === "login" ? "Your next meaningful step is waiting." : "A thoughtful workspace is only a minute away."}</p>

            <form onSubmit={submit} className="mt-9 space-y-5">
              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="First name" value={form.firstName} onChange={(value) => setForm({ ...form, firstName: value })} autoComplete="given-name" placeholder="Archer" />
                  <Field label="Last name" value={form.lastName} onChange={(value) => setForm({ ...form, lastName: value })} autoComplete="family-name" placeholder="Zou" />
                </div>
              )}
              <Field label="Email address" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} autoComplete="email" placeholder="you@company.com" />
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-ink">Password</span>
                <span className="relative block">
                  <input required minLength={mode === "register" ? 8 : undefined} type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "register" ? "At least 8 characters" : "Your password"} className="field pr-12" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink" aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>

              {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">{error}</div>}

              <button disabled={busy} className="group flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 font-semibold text-white shadow-[0_10px_30px_rgba(24,51,44,.18)] transition hover:-translate-y-0.5 hover:bg-[#23483e] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? <LoaderCircle className="animate-spin" size={19} /> : <>{mode === "login" ? "Enter your workspace" : "Create my workspace"}<ArrowRight size={18} className="transition group-hover:translate-x-0.5" /></>}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-muted">
              {mode === "login" ? "New to Daymark?" : "Already have an account?"}{" "}
              <button onClick={() => switchMode(mode === "login" ? "register" : "login")} className="font-bold text-forest underline decoration-forest/25 underline-offset-4 hover:decoration-forest">
                {mode === "login" ? "Create an account" : "Sign in instead"}
              </button>
            </p>

            <div className="mt-10 flex items-center justify-center gap-2 text-xs text-muted/80"><Check size={14} className="text-forest" /> Secure token-based authentication</div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Field({ label, value, onChange, ...props }: { label: string; value: string; onChange: (value: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-ink">{label}</span><input required value={value} onChange={(event) => onChange(event.target.value)} className="field" {...props} /></label>;
}
