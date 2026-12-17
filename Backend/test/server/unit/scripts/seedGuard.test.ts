import { checkSeedAllowed } from "../../../../scripts/seed-guard";

describe("seed-guard checkSeedAllowed", () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it("refuses in production without opt-in", () => {
        const r = checkSeedAllowed({ NODE_ENV: "production" });
        expect(r.allowed).toBe(false);
        expect(r.message).toMatch(/Refusing to seed demo accounts/);
        expect(r.message).toMatch(/ALLOW_DEMO_SEED=1/);
    });

    it.each(["0", "true", "", "yes"])("still refuses when ALLOW_DEMO_SEED=%j (only '1' opts in)", (v) => {
        expect(checkSeedAllowed({ NODE_ENV: "production", ALLOW_DEMO_SEED: v }).allowed).toBe(false);
    });

    it("allows production with ALLOW_DEMO_SEED=1", () => {
        expect(checkSeedAllowed({ NODE_ENV: "production", ALLOW_DEMO_SEED: "1" })).toEqual({ allowed: true });
    });

    it.each(["development", "test", "staging", undefined])("allows NODE_ENV=%s", (env) => {
        expect(checkSeedAllowed({ NODE_ENV: env } as NodeJS.ProcessEnv).allowed).toBe(true);
    });

    it("defaults to process.env", () => {
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("ALLOW_DEMO_SEED", undefined);
        expect(checkSeedAllowed().allowed).toBe(false);
    });
});
