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

    it("email logo PNGs are 300 px wide transparent lockups with the 1229:357 aspect, and templates size them to match", () => {
        const assets = path.join(SRC, "utils", "email-templates", "assets");
        for (const n of ["light", "dark"]) {
            const buf = fs.readFileSync(path.join(assets, `zephyra-logo-${n}@2x.png`));
            expect(buf.toString("ascii", 1, 4)).toBe("PNG");
            expect(buf.readUInt32BE(16)).toBe(300);
            expect(buf.readUInt32BE(20)).toBe(87);
            expect(buf.readUInt8(25)).toBe(6); // colour type 6 = RGBA (transparent)
        }
        const templates = (dir: string): string[] =>
            fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? templates(path.join(dir, e.name)) : e.name.endsWith(".html") ? [path.join(dir, e.name)] : []));
        const withLogo = templates(path.join(SRC, "utils", "email-templates")).filter((f) => fs.readFileSync(f, "utf8").includes("cid:app-logo-light"));
        expect(withLogo).toHaveLength(6);
        for (const f of withLogo) {
            const html = fs.readFileSync(f, "utf8");
            expect(html).toContain('width="140" height="41" alt="{{productName}}"');
            expect(html).not.toContain('width="150" height="45"');
        }
    });
});
