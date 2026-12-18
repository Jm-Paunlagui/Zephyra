"use client";

/**
 * Login.view.tsx — Login page.
 *
 * Presentation layer only. All logic lives in auth.hook.ts.
 * Uses the Zephyra design-system components throughout. Layout: one floating split card (art panel + form);
 * below `lg` the art panel collapses to a short headline banner above the form.
 */

import { BRAND } from "@/config/brand";
import { LockClosedIcon, UserIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Navigate } from "@/lib/navigation";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";

import Input from "@/components/forms/Input";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Logo from "@/components/ui/Logo";
import { H1 } from "@/components/ui/typography/Heading";
import LoginArt from "@/features/auth/LoginArt";
import { useAuth } from "@/features/auth/auth.hook";
import type { NavigationPath } from "@/lib/navigation/types";
import { hasSessionHint, resolveSignedInDestination } from "@/features/auth/signedInDestination";
import type { AuthHookText, AuthText } from "@/features/auth/i18n/en-US";
import { useLoginArtPair } from "@/features/auth/useLoginArtPair.hook";
import { formatText } from "@/i18n/format";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || BRAND.name;

function formatCountdown(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/** Field a local (client-side) validation error belongs to. Key-based so translated text never breaks the wiring. */
type LocalError = "" | "username" | "password";

export interface LoginViewProps {
    text: AuthText["login"];
    hookText: AuthHookText;
}

export default function LoginView({ text, hookText }: LoginViewProps) {
    const { loading, error, integrityError, login, rateLimitSeconds, clearRateLimit } = useAuth(hookText);
    const [form, setForm] = useState({ username: "", password: "" });
    const [errorEffect, setErrorEffect] = useState(false);
    const [localError, setLocalError] = useState<LocalError>("");
    const [countdown, setCountdown] = useState(0);
    // Art-panel headline + tagline: theme-matched per-locale pool, lazy-loaded and latched after hydration.
    const art = useLoginArtPair(text.welcome);

    // Already signed in (valid session) → back to where they left off, or their role page, instead of
    // a login form they have already cleared. The form still renders meanwhile, so a stale hint costs
    // the visitor nothing; no hint → no request at all.
    const [signedInTarget, setSignedInTarget] = useState<NavigationPath | null>(null);
    useEffect(() => {
        if (!hasSessionHint()) return undefined;
        let active = true;
        resolveSignedInDestination()
            .then((dest) => {
                if (active && dest) setSignedInTarget(dest);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    // Seed `countdown` from `rateLimitSeconds` whenever the hook reports a new
    // value (including going back to falsy after a successful clear). Adjusted
    // during render — not in a useEffect — per React's documented "adjusting
    // state when a prop changes" pattern (see SearchInput.tsx / Datepicker.tsx):
    // it lands in the same commit as the prop change instead of a synchronous
    // setState-in-effect that triggers a second render.
    const [prevRateLimitSeconds, setPrevRateLimitSeconds] = useState(rateLimitSeconds);
    if (rateLimitSeconds !== prevRateLimitSeconds) {
        setPrevRateLimitSeconds(rateLimitSeconds);
        setCountdown(rateLimitSeconds || 0);
    }

    // Effect owns ONLY the interval subscription — no synchronous setState in
    // its body. The per-tick decrement below runs inside the setInterval
    // callback (deferred, not synchronous with the effect's own execution),
    // so it does not trip react-hooks/set-state-in-effect.
    useEffect(() => {
        if (!rateLimitSeconds) return;
        const id = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(id);
                    clearRateLimit();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(id);
    }, [rateLimitSeconds, clearRateLimit]);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        setErrorEffect(false);
        setLocalError("");
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (loading || countdown > 0) return;

        if (!form.username.trim()) {
            setLocalError("username");
            setErrorEffect(true);
            return;
        }
        if (!form.password.trim()) {
            setLocalError("password");
            setErrorEffect(true);
            return;
        }

        const ok = await login(form);
        if (!ok) setErrorEffect(true);
    };

    const localMessage = localError ? text[localError].required : "";
    const displayError = localMessage || error?.message;

    if (signedInTarget) return <Navigate to={signedInTarget} replace />;

    return (
        <ErrorBoundary>
            {/* Floating split card: art panel (banner on mobile) + form panel */}
            <Card variant="elevated" padding="none" className={`transition-smooth backface-hidden ${errorEffect ? "animate-shake ring-2 ring-danger-400" : ""}`} onAnimationEnd={() => setErrorEffect(false)}>
                <div className="grid lg:grid-cols-2">
                    {/* Art panel — solid fill + scrim under the copy keep the ink >= 4.5:1 on every palette. Light: primary-400 + --on-accent-text. Dark: deeper primary-800 + --on-accent-darkest-text (quieter next to the near-black form); the art reads --art-* so its tints step down with it. */}
                    <div className="relative flex items-end h-36 overflow-hidden lg:h-auto lg:min-h-155 bg-primary-400 dark:bg-primary-800 [--art-ink:var(--on-accent-text)] dark:[--art-ink:var(--on-accent-darkest-text)] [--art-deep:var(--color-primary-600)] dark:[--art-deep:var(--color-primary-500)] [--art-deeper:var(--color-primary-700)] dark:[--art-deeper:var(--color-primary-600)]">
                        <LoginArt />
                        <div className="absolute inset-x-0 bottom-0 h-full lg:h-[55%] bg-linear-to-t from-primary-400 dark:from-primary-800 from-70% lg:from-60% to-transparent" />
                        <div className="relative z-10 px-6 pb-5 lg:px-12 lg:pb-12 text-(--art-ink)">
                            <p className="flex items-end min-h-[2lh] text-2xl lg:text-4xl font-brand-bold" data-testid="login-art-headline">
                                {art.headline}
                            </p>
                            {/* Tagline: desktop only (the mobile banner is headline-only); two lines reserved so no pair reflows the panel */}
                            <p className="hidden lg:block mt-3 min-h-[2lh] text-lg text-balance font-brand" data-testid="login-art-tagline">
                                {art.tagline}
                            </p>
                        </div>
                    </div>

                    {/* Form panel */}
                    <div className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
                        {/* Logo — theme-aware. The lockup SVG carries 67/357 of its height as clear space left of the mark (0.1877 x height): the negative margin pulls the mark flush with the title's left edge. */}
                        <div className="mb-6 animate-fade-in-up">
                            <Logo className="w-auto h-10 md:h-12 -ml-[0.47rem] md:-ml-[0.56rem]" />
                        </div>

                        {/* Title */}
                        <H1 size="h4" className="animate-fade-in-up">
                            {formatText(text.title, { app: APP_NAME })}
                        </H1>

                        {/* Form */}
                        <form className="mt-6 lg:mt-8 space-y-4 animate-fade-in-up" style={{ animationDelay: "0.2s" }} onSubmit={handleSubmit}>
                            <Input label={text.username.label} name="username" type="text" placeholder={text.username.placeholder} value={form.username} onChange={handleChange} autoComplete="username" leftIcon={UserIcon} error={errorEffect && localError === "username" ? localMessage : undefined} />

                            <Input label={text.password.label} name="password" type="password" placeholder={text.password.placeholder} value={form.password} onChange={handleChange} autoComplete="current-password" leftIcon={LockClosedIcon} error={errorEffect && localError === "password" ? localMessage : undefined} />

                            {/* Rate-limit lockout alert */}
                            {countdown > 0 && (
                                <Alert variant="warning" title={text.rateLimit.title} size="sm">
                                    {formatText(text.rateLimit.body, { time: formatCountdown(countdown) })}
                                </Alert>
                            )}

                            {/* Account integrity error (tampered/corrupted record) */}
                            {integrityError && displayError && countdown === 0 && (
                                <Alert variant="warning" title={text.integrityTitle} size="sm" dismissible>
                                    {displayError}
                                </Alert>
                            )}

                            {/* Server error (non-rate-limit, non-integrity) */}
                            {!integrityError && error && !localError && countdown === 0 && <ApiErrorAlert error={error} onDismiss={() => {}} />}

                            {/* Actions */}
                            <div className="flex flex-col gap-3 pt-2 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
                                <Button type="submit" variant="gradient" size="lg" fullWidth loading={loading} disabled={loading || countdown > 0}>
                                    {loading ? text.submit.busy : countdown > 0 ? formatText(text.submit.lockedOut, { time: formatCountdown(countdown) }) : text.submit.idle}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </Card>
        </ErrorBoundary>
    );
}
