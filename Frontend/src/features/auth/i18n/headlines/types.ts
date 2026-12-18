/** One sign-in art-panel entry: a playful headline plus the calm tagline shown under it. */
export interface LoginArtPair {
    readonly headline: string;
    readonly tagline: string;
}

/** Mood themes that group the art-panel copy; a headline is only ever paired with a tagline of the same theme. */
export type ArtTheme = "breeze" | "sky" | "momentum" | "calm" | "fresh" | "light" | "craft" | "play" | "journey" | "rest";

/** An art-panel pair plus the theme both of its lines belong to. */
export interface ThemedLoginArtPair extends LoginArtPair {
    readonly theme: ArtTheme;
}

/** The authored lines of one theme (a locale file holds one of these per {@link ArtTheme}). */
export interface ThemeLines {
    readonly headlines: readonly string[];
    readonly taglines: readonly string[];
}
