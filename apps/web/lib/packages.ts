import { readFile } from "node:fs/promises";
import { join } from "node:path";
import * as z from "zod";

export type Package = { name: string; licence: string; url: string };

const lock = z.object({
  packages: z.record(z.string(), z.object({
    version: z.string().optional(), license: z.string().optional(), link: z.boolean().optional(),
    dev: z.boolean().optional(), devOptional: z.boolean().optional(), optional: z.boolean().optional(),
  })),
});

/** Every package the app is made of, read from the lock file while the page is built. One without a licence stops the build. */
export async function packages(): Promise<Package[]> {
  const root = process.cwd().endsWith(join("apps", "web")) ? join(process.cwd(), "..", "..") : process.cwd();
  const read = lock.parse(JSON.parse(await readFile(join(root, "package-lock.json"), "utf8")));
  const found = new Map<string, Package>();
  for (const [path, p] of Object.entries(read.packages)) {
    // Ours, tools for building and testing, and parts for other kinds of computers aren't in the app.
    if (!path.startsWith("node_modules/") || p.link || p.dev || p.devOptional || p.optional) continue;
    const name = path.slice(path.lastIndexOf("node_modules/") + "node_modules/".length);
    if (!p.license) throw new Error(`${name} has no licence, so it can't be credited`);
    found.set(name, { name, licence: p.license, url: `https://www.npmjs.com/package/${name}` });
  }
  return [...found.values()].toSorted((a, b) => a.name.localeCompare(b.name));
}
