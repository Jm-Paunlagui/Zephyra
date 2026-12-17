/**
 * Logo — Theme-aware Zephyra logo component.
 *
 * Props:
 *   variant   — 'auto'|'light'|'dark'|'white'|'chrome'
 *                auto   = follows current theme
 *                light  = gradient mark + ink wordmark   (for light backgrounds)
 *                dark   = gradient mark + light wordmark (for dark backgrounds)
 *                white  = all-white                 (for coloured / gradient backgrounds)
 *                chrome = zone-adaptive — renders BOTH marks and lets CSS (driven by
 *                         the `data-chrome-from` attribute computed by applyPaletteVars())
 *                         show the correct one for the sidebar-header chrome gradient's
 *                         left zone. Never hardcodes white — pale palettes make a raw
 *                         white mark invisible. Use for the desktop SidebarHeader logo.
 *   className — sizing & layout classes (default: "h-8 w-auto")
 *   alt       — alt text
 */
import type { StaticImageData } from "next/image";

import { useTheme } from "@/contexts/theme/useTheme";
import { assetSrc } from "@/components/ui/assetSrc";
import { BRAND } from "@/config/brand";

import logoLightSvg from "@/assets/zephyra/zephyra-logo-light.svg";
import logoDarkSvg from "@/assets/zephyra/zephyra-logo-dark.svg";
import logoWhiteSvg from "@/assets/zephyra/zephyra-logo-white.svg";

// next/image-types types every `*.svg` import as `any`; the bundler yields StaticImageData (Vitest: a URL string).
const logoLight = logoLightSvg as StaticImageData;
const logoDark = logoDarkSvg as StaticImageData;
const logoWhite = logoWhiteSvg as StaticImageData;

const VARIANTS = { light: logoLight, dark: logoDark, white: logoWhite };

export interface LogoProps {
    /** auto = follows theme; light/dark/white fixed; chrome = zone-adaptive (renders both marks, CSS picks). */
    variant?: "auto" | "light" | "dark" | "white" | "chrome";
    /** Sizing & layout classes (default "h-8 w-auto"). */
    className?: string;
    alt?: string;
}

export default function Logo({ variant = "auto", className = "h-8 w-auto", alt = BRAND.name }: LogoProps) {
    const { isDark } = useTheme();

    if (variant === "chrome") {
        return (
            <>
                <img src={assetSrc(logoWhite)} alt={alt} className={`logo-on-chrome-dark ${className}`} />
                <img src={assetSrc(logoLight)} alt={alt} className={`logo-on-chrome-light ${className}`} />
            </>
        );
    }

    const src = variant === "auto" ? (isDark ? logoDark : logoLight) : (VARIANTS[variant] ?? logoLight);

    return <img src={assetSrc(src)} alt={alt} className={className} />;
}
