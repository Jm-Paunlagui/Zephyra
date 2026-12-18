/**
 * Login.page.tsx — sign-in server shell (no directive, no hooks).
 *
 * Layout only: fixed (scrollable) wrapper, background image and blur overlay, centring containers. It holds NO
 * credential state, no auth hook, no HTTP client and no CSRF handling: the form, validation, the
 * CSRF-backed POST and the redirect logic all live in the client island `Login.view.tsx`.
 *
 * Imported only by src/app/[lang]/auth/page.tsx and tests.
 */

import type { StaticImageData } from "next/image";

import backdropSvg from "@/assets/zephyra/zephyra-backdrop.svg";
import { assetSrc } from "@/components/ui/assetSrc";
import LoginView from "@/features/auth/Login.view";
import { getAuthText } from "@/features/auth/i18n";
import type { Locale } from "@/i18n/config";

export function LoginPage({ lang }: { lang: Locale }) {
    const t = getAuthText(lang);

    return (
        <div className="fixed flex items-center w-full h-full min-h-screen overflow-y-auto font-brand">
            {/* Background image */}
            <div className="absolute inset-0 -z-10">
                <img alt="" className="object-cover w-full h-full" src={assetSrc(backdropSvg as StaticImageData)} />
            </div>

            {/* Blur overlay */}
            <div className="absolute inset-0 z-0">
                <div className="w-full h-full transition-colors duration-(--duration-moderate) bg-white/20 dark:bg-black/90 backdrop-blur-3xl" />
            </div>

            {/* Page content */}
            <div className="relative z-10 w-full">
                <div className="container h-full mx-auto">
                    <div className="flex items-center justify-center h-full min-h-screen py-8">
                        <div className="w-11/12 max-w-md md:max-w-xl lg:max-w-260">
                            <LoginView text={t.login} hookText={t.hook} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LoginPage;
