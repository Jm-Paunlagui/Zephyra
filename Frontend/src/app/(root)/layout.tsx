/**
 * Root layout for the bare "/" entry only (a second root layout, so it carries
 * its own <html>). In production IIS redirects "/" by Accept-Language before
 * this page is ever served; this is the dev-server and fallback path.
 */
import type { ReactNode } from "react";

import { BRAND } from "@/config/brand";

export const metadata = { title: BRAND.name };

export default function RootEntryLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
