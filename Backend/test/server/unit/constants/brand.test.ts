import fs from "node:fs";
import path from "node:path";

const ORIGINAL_APP_NAME = process.env.APP_NAME;

afterEach(() => {
    if (ORIGINAL_APP_NAME === undefined) delete process.env.APP_NAME;
    else process.env.APP_NAME = ORIGINAL_APP_NAME;
    vi.resetModules();
});

describe("getProductName", () => {
    it("defaults to Zephyra when APP_NAME is unset", async () => {
        delete process.env.APP_NAME;
        vi.resetModules();
        const { getProductName } = await import("../../../../src/constants/brand");
        expect(getProductName()).toBe("Zephyra");
    });

    it("defaults to Zephyra when APP_NAME is empty", async () => {
        process.env.APP_NAME = "";
        vi.resetModules();
        const { getProductName } = await import("../../../../src/constants/brand");
        expect(getProductName()).toBe("Zephyra");
    });

    it("honours the APP_NAME override", async () => {
        process.env.APP_NAME = "Acme Portal";
        vi.resetModules();
        const { getProductName } = await import("../../../../src/constants/brand");
        expect(getProductName()).toBe("Acme Portal");
    });

    it("reads APP_NAME at call time, so a change after import is honoured", async () => {
        delete process.env.APP_NAME;
        vi.resetModules();
        const { getProductName } = await import("../../../../src/constants/brand");
        expect(getProductName()).toBe("Zephyra");
        process.env.APP_NAME = "LateName";
        expect(getProductName()).toBe("LateName");
    });
});

describe("brand guard", () => {
    const SRC = path.resolve(__dirname, "../../../../src");
    // Built from fragments so this file itself never contains the retired names.
    const BANNED = new RegExp(["au", "movio"].join("") + "|" + ["cather", "ine"].join(""), "i");
    const TEXT_EXT = new Set([".ts", ".js", ".json", ".html", ".css", ".md", ".sql", ".txt"]);

    /** Collects every text file under `dir` (iterative, O(files)). */
    const walk = (dir: string): string[] => {
        const out: string[] = [];
        const stack = [dir];
        while (stack.length) {
            const cur = stack.pop() as string;
            for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
                const p = path.join(cur, e.name);
                if (e.isDirectory()) stack.push(p);
                else if (TEXT_EXT.has(path.extname(e.name).toLowerCase())) out.push(p);
            }
        }
        return out;
    };

    it("keeps the old brand names out of Backend/src (file names and contents)", () => {
        const offenders: string[] = [];
        for (const file of walk(SRC)) {
            if (BANNED.test(path.basename(file)) || BANNED.test(fs.readFileSync(file, "utf8"))) {
                offenders.push(path.relative(SRC, file));
            }
        }
        expect(offenders).toEqual([]);
    });

    it("ships no old-brand logo assets", () => {
        const assets = path.join(SRC, "utils", "email-templates", "assets");
        const names = fs.readdirSync(assets);
        expect(names.filter((n) => BANNED.test(n))).toEqual([]);
        expect(names).toEqual(expect.arrayContaining(["zephyra-logo-light@2x.png", "zephyra-logo-dark@2x.png"]));
    });
});
