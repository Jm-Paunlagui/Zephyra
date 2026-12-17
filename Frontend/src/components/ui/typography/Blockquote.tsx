/**
 * Blockquote — Pull-quote or citation.
 *
 * Props: cite, variant ('default'|'border'|'card'), children
 */
import type { ReactNode } from "react";

const V = {
    default: "border-l-4 border-primary-400 pl-6 py-1",
    border: "border-l-4 border-secondary-400 pl-6 py-1",
    card: "bg-primary-50 dark:bg-primary-400/5 border border-primary-400/20 rounded-surface p-6",
};

export interface BlockquoteProps {
    cite?: ReactNode;
    variant?: keyof typeof V;
    children?: ReactNode;
}

export function Blockquote({ cite, variant = "default", children }: BlockquoteProps) {
    return (
        <figure className={`my-6 font-brand ${V[variant] ?? V.default}`}>
            <blockquote className="text-lg italic leading-relaxed md:text-xl text-black/75 dark:text-white/75">"{children}"</blockquote>
            {cite && <figcaption className="mt-3 text-sm text-(--accent-foreground) font-brand-bold"> {cite}</figcaption>}
        </figure>
    );
}

export default Blockquote;
