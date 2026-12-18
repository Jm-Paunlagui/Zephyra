import type { ArtTheme, ThemeLines, ThemedLoginArtPair } from "./types";

/** Theme order: the order themes appear in a locale's pool (and so in `PAIRS`). */
export const ART_THEMES: readonly ArtTheme[] = ["breeze", "sky", "momentum", "calm", "fresh", "light", "craft", "play", "journey", "rest"];

/** Function words (any locale) that never count as a repeated word. */
const STOP_WORDS = [
    // en
    "your", "with", "that", "this", "from", "have", "when", "what", "will", "into", "then", "than", "they", "there", "more", "just", "only", "every", "does", "been", "some", "much", "most", "very", "over", "also", "each", "here", "them", "about", "after", "before", "where", "while", "whatever",
    // de
    "dein", "deine", "deinen", "deiner", "deinem", "einen", "eine", "einem", "einer", "nicht", "noch", "aber", "auch", "wird", "sind", "sich", "oder", "wenn", "dass", "dann", "dich", "mehr", "immer", "jeden", "jede", "wieder", "wieso", "damit", "dort", "doch", "kein", "keine",
    // es
    "para", "como", "pero", "tiene", "todo", "toda", "todos", "cada", "hasta", "desde", "sobre", "entre", "donde", "porque", "cuando", "tienes", "algo", "otro", "esta", "este", "esto", "bien", "solo",
    // fr
    "pour", "avec", "dans", "vous", "votre", "vos", "plus", "mais", "tout", "tous", "toute", "sans", "cette", "comme", "sont", "chaque", "quand", "moins", "aussi", "leur", "elle", "nous", "bien", "tres",
    // it
    "come", "sono", "della", "nella", "tutto", "tutti", "ogni", "dove", "quando", "senza", "anche", "alla", "delle", "degli", "questo", "questa", "quello", "sempre", "ancora", "molto", "cosa",
];

/** Lower-case and strip diacritics. */
function fold(word: string): string {
    return word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

/** Drop a plural "s", keep the first 5 letters: wind/winds, light/lighter, breeze/breezy collide. */
function stem(word: string): string {
    const base = fold(word);
    const singular = base.length > 4 && base.endsWith("s") ? base.slice(0, -1) : base;
    return singular.slice(0, 5);
}

const STOP: ReadonlySet<string> = new Set(STOP_WORDS.map(fold));

/** The content-word stems of a line: words of 4+ letters that are not function words. O(n). */
export function contentStems(text: string): ReadonlySet<string> {
    const out = new Set<string>();
    for (const word of text.match(/\p{L}+/gu) ?? []) {
        if (word.length < 4 || STOP.has(fold(word))) continue;
        out.add(stem(word));
    }
    return out;
}

/** True when the two lines repeat a content word (so the tagline would echo the headline). */
export function sharesWords(a: string, b: string): boolean {
    const left = contentStems(a);
    for (const s of contentStems(b)) if (left.has(s)) return true;
    return false;
}

/**
 * Pair each headline with a tagline of the SAME theme. Per theme this is a maximum bipartite matching (Kuhn's
 * augmenting paths, headlines and candidates visited in authored order, so the result is deterministic) over the
 * edges "tagline repeats no content word of the headline". Each tagline is used at most once; lines left without
 * a partner are dropped. `first` is pinned as pair [0] (the dictionary's first-paint pair) and excluded from the
 * matching, so it never appears twice.
 *
 * @param lines - Authored lines per theme.
 * @param first - The fixed first-paint pair (equals `login.welcome`).
 * @returns `[first, ...pairs]`, grouped by theme in {@link ART_THEMES} order. O(T * H * E) per theme, run once on load.
 */
export function buildPairs(lines: Readonly<Record<ArtTheme, ThemeLines>>, first: ThemedLoginArtPair): readonly ThemedLoginArtPair[] {
    const pairs: ThemedLoginArtPair[] = [first];
    for (const theme of ART_THEMES) {
        const heads = lines[theme].headlines.filter((h) => h !== first.headline);
        const tags = lines[theme].taglines.filter((t) => t !== first.tagline);
        const owner: number[] = new Array<number>(tags.length).fill(-1);
        const compatible = heads.map((h) => tags.map((t) => !sharesWords(h, t)));
        const augment = (h: number, seen: boolean[]): boolean => {
            for (let t = 0; t < tags.length; t++) {
                if (!compatible[h]?.[t] || seen[t]) continue;
                seen[t] = true;
                const current = owner[t] ?? -1;
                if (current < 0 || augment(current, seen)) {
                    owner[t] = h;
                    return true;
                }
            }
            return false;
        };
        heads.forEach((_, h) => augment(h, new Array<boolean>(tags.length).fill(false)));
        const tagOf = new Map<number, number>();
        owner.forEach((h, t) => {
            if (h >= 0) tagOf.set(h, t);
        });
        heads.forEach((headline, h) => {
            const t = tagOf.get(h);
            if (t !== undefined) pairs.push({ headline, tagline: tags[t] ?? "", theme });
        });
    }
    return pairs;
}
