/**
 * LoginArt.tsx — decorative geometric artwork for the sign-in art panel.
 *
 * Presentation only: ONE inline SVG, `aria-hidden`, no data, no handlers. Every colour is a CSS
 * variable from the palette system (`--color-primary-*`, `--color-secondary-*`, `--on-accent-text`),
 * never a literal, so all registered palettes and both themes recolour it for free.
 *
 * Contrast contract: the panel behind it is a solid `bg-primary-400` fill (`bg-primary-800` in dark) and the overlaid copy uses
 * `--art-ink` (`--on-accent-text` / `--on-accent-darkest-text`). The art only carries shapes ABOVE the copy; the view lays an opaque scrim of the
 * same fill under the text, so no shape ever reduces the copy's contrast.
 *
 * Motion: two shapes drift very slowly via the design-system `animate-float-*` loops, which the global
 * prefers-reduced-motion block neutralises (`motion-reduce:animate-none` is added as belt and braces).
 */

const PRIMARY_300 = "var(--color-primary-300)";
/** `--art-deep` / `--art-deeper` are set by the panel (dark mode steps them down one shade); fall back to the light-mode shades. */
const PRIMARY_600 = "var(--art-deep, var(--color-primary-600))";
const PRIMARY_700 = "var(--art-deeper, var(--color-primary-700))";
const SECONDARY_400 = "var(--color-secondary-400)";
/** Line/ink colour: the palette's own "text on accent" token (white or near-black, whichever clears 4.5:1). */
const INK = "var(--art-ink, var(--on-accent-text))";

const n = (value: number): string => value.toFixed(1);

/** Smooth closed blob (Catmull-Rom to Bezier) with a deterministic wobble. O(points). */
function blobPath(cx: number, cy: number, radius: number, phase: number, points = 10): string {
    const pts = Array.from({ length: points }, (_, i) => {
        const angle = (i / points) * Math.PI * 2;
        const r = radius * (1 + 0.14 * Math.sin(3 * angle + phase) + 0.07 * Math.cos(2 * angle - phase));
        return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
    });
    const at = (i: number) => pts[(i + points) % points]!;
    let d = `M${n(at(0)[0])} ${n(at(0)[1])}`;
    for (let i = 0; i < points; i++) {
        const p0 = at(i - 1);
        const p1 = at(i);
        const p2 = at(i + 1);
        const p3 = at(i + 2);
        d += ` C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
    }
    return `${d}Z`;
}

/** Star / burst polygon points. O(points). */
function starPoints(cx: number, cy: number, outer: number, inner: number, spikes: number): string {
    return Array.from({ length: spikes * 2 }, (_, i) => {
        const r = i % 2 === 0 ? outer : inner;
        const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        return `${n(cx + r * Math.cos(angle))},${n(cy + r * Math.sin(angle))}`;
    }).join(" ");
}

/** Wavy line: one quadratic bump then smooth repeats. */
function wavePath(x: number, y: number, segments: number, step = 28, amplitude = 9): string {
    return `M${x} ${y} q${step / 2} ${-amplitude * 2} ${step} 0` + ` t${step} 0`.repeat(segments - 1);
}

const DOT_COLUMNS = Array.from({ length: 7 }, (_, i) => 372 + i * 20);
const DOT_ROWS = Array.from({ length: 7 }, (_, i) => 32 + i * 20);
const CONTOURS = Array.from({ length: 6 }, (_, i) => 34 + i * 22);
const RINGS = [52, 82, 112, 142];
const STRIPES = Array.from({ length: 7 }, (_, i) => i * 13);
const PLUSES: readonly (readonly [number, number])[] = [
    [66, 196],
    [262, 62],
    [446, 262],
    [300, 316],
];

export default function LoginArt({ className = "" }: { className?: string }) {
    return (
        <svg className={`absolute inset-0 w-full h-full ${className}`} viewBox="0 0 520 640" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" focusable="false">
            {/* Soft organic shapes: quarter-circle, half-disc, blobs */}
            <path d="M0 0H250A250 250 0 0 1 0 250Z" style={{ fill: PRIMARY_600, opacity: 0.5 }} />
            <path d="M520 190A160 160 0 0 0 520 510Z" style={{ fill: SECONDARY_400, opacity: 0.75 }} />
            <path d="M0 330A120 120 0 0 1 0 570Z" style={{ fill: PRIMARY_300, opacity: 0.4 }} />
            <path className="motion-safe:animate-float motion-reduce:animate-none" d={blobPath(300, 150, 78, 0.6)} style={{ fill: PRIMARY_300, opacity: 0.55 }} />
            <path d={blobPath(420, 470, 56, 2.1)} style={{ fill: PRIMARY_700, opacity: 0.4 }} />

            {/* Concentric ring arcs hugging the left edge */}
            <g fill="none" strokeWidth="1.5" style={{ stroke: INK, opacity: 0.3 }}>
                {RINGS.map((r) => (
                    <circle key={r} cx="0" cy="450" r={r} />
                ))}
            </g>

            {/* Topographic contour lines */}
            <g fill="none" strokeWidth="1.2" style={{ stroke: INK, opacity: 0.24 }}>
                {CONTOURS.map((r, i) => (
                    <path key={r} d={blobPath(206, 372, r, 0.4 + i * 0.28)} />
                ))}
            </g>

            {/* Hatched stripes block */}
            <g transform="translate(392 238) rotate(-24)" strokeWidth="5" strokeLinecap="round" style={{ stroke: PRIMARY_700, opacity: 0.55 }}>
                {STRIPES.map((x) => (
                    <line key={x} x1={x} y1="0" x2={x} y2="70" />
                ))}
            </g>

            {/* Dotted grid, top right */}
            <g style={{ fill: INK, opacity: 0.55 }}>{DOT_ROWS.map((y) => DOT_COLUMNS.map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" />))}</g>

            {/* Wavy lines */}
            <path d={wavePath(36, 292, 5)} fill="none" strokeWidth="2.5" strokeLinecap="round" style={{ stroke: INK, opacity: 0.55 }} />
            <path d={wavePath(150, 104, 4)} fill="none" strokeWidth="2.5" strokeLinecap="round" style={{ stroke: INK, opacity: 0.4 }} />

            {/* Plus signs */}
            <g strokeWidth="2.5" strokeLinecap="round" style={{ stroke: INK, opacity: 0.7 }}>
                {PLUSES.map(([x, y]) => (
                    <path key={`${x}-${y}`} d={`M${x - 8} ${y}H${x + 8}M${x} ${y - 8}V${y + 8}`} />
                ))}
            </g>

            {/* Small circles */}
            <circle cx="196" cy="226" r="7" fill="none" strokeWidth="2.5" style={{ stroke: INK, opacity: 0.7 }} />
            <circle cx="92" cy="86" r="5" style={{ fill: INK, opacity: 0.7 }} />
            <circle cx="344" cy="238" r="9" style={{ fill: SECONDARY_400, opacity: 0.9 }} />
            <circle cx="478" cy="398" r="6" style={{ fill: INK, opacity: 0.6 }} />

            {/* Burst */}
            <polygon className="motion-safe:animate-float-sm motion-reduce:animate-none" points={starPoints(112, 300, 30, 13, 8)} style={{ fill: INK, opacity: 0.85 }} />
        </svg>
    );
}
