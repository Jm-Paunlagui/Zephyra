"use client";

import { useEffect, useState } from "react";

import type { LoginArtPair } from "@/features/auth/i18n/headlines/types";
import { pickLoginArtPair } from "@/features/auth/loginArtPair";
import { useLocale } from "@/i18n/LocaleProvider";
import type { Locale } from "@/i18n/config";

/**
 * One lazy loader per locale: only the active locale's pool (a few hundred theme-matched headline/tagline pairs per locale) is fetched,
 * as its own chunk, so the shared bundles and the other four locales never carry it.
 */
const POOLS: Readonly<Record<Locale, () => Promise<{ readonly PAIRS: readonly LoginArtPair[] }>>> = {
    en: () => import("@/features/auth/i18n/headlines/en-US"),
    de: () => import("@/features/auth/i18n/headlines/de"),
    es: () => import("@/features/auth/i18n/headlines/es"),
    fr: () => import("@/features/auth/i18n/headlines/fr"),
    it: () => import("@/features/auth/i18n/headlines/it"),
};

/**
 * Rotating art-panel headline + tagline, picked together. Hydration-safe: the prerender, the hydration pass
 * and any failed chunk load show `fallback` (the dictionary's fixed pair); once the active locale's pool has
 * loaded (effects only run after hydration) one pair is picked at random and latched for the life of the
 * mount, so typing or countdown ticks never change it but every visit differs.
 *
 * @param fallback - The fixed pair from the dictionary (`login.welcome`).
 * @returns The pair to render. O(1) per render; one O(1) random pick per mount.
 */
export function useLoginArtPair(fallback: LoginArtPair): LoginArtPair {
    const locale = useLocale();
    const [picked, setPicked] = useState<LoginArtPair | null>(null);

    useEffect(() => {
        let live = true;
        POOLS[locale]()
            .then(({ PAIRS }) => {
                if (live) setPicked(pickLoginArtPair(PAIRS));
            })
            .catch(() => undefined);
        return () => {
            live = false;
        };
    }, [locale]);

    return picked ?? fallback;
}
