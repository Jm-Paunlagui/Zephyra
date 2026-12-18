/**
 * loginArtPair.ts — random pick for the art-panel headline/tagline pair.
 *
 * The pool itself is per-locale feature text (`features/auth/i18n/headlines/`). Entries vary in length but are
 * hard-capped, and the art copy block reserves two lines each, so nothing reflows (enforced by
 * test/unit/features/login.page.test.tsx and e2e/login-art-contrast.spec.ts).
 */

/**
 * Pick one art-panel headline/tagline pair at random. The pair is chosen as one unit so the tagline always
 * matches the headline above it.
 *
 * @param pool - The locale's pair pool.
 * @param random - Injectable for tests.
 * @returns A pair from the pool.
 */
export function pickLoginArtPair<T>(pool: readonly T[], random: () => number = Math.random): T {
    return pool[Math.floor(random() * pool.length)] ?? (pool[0] as T);
}
