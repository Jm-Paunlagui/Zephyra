import { BRAND } from "@/config/brand";

const GRADIENT = "linear-gradient(to right, #62BDC9, #D29AE6)";

export default function SuspenseScreen() {
    return (
        <div className="flex min-h-screen items-center justify-center flex-col gap-6" style={{ background: "linear-gradient(135deg, #0B1016 0%, #111821 50%, #0B1016 100%)" }}>
            <h1 className="text-3xl font-extrabold uppercase tracking-widest bg-clip-text text-transparent" style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: "text" }}>
                {BRAND.name}
            </h1>

            <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                    <div key={i} className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: GRADIENT, animationDelay: `${i * 0.2}s` }} />
                ))}
            </div>
        </div>
    );
}
