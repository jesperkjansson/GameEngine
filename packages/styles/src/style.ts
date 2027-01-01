import { z } from "zod";

/**
 * A style: everything about how the engine looks, and nothing it can do.
 * Styles are passed between strangers, so each value is held to what it is
 * for; none of them can carry a web address or a piece of CSS.
 */

const colour = z.string().regex(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, "must be a colour like #1d1d1b");
const font = z.string().regex(/^[\p{L}\p{N} -]{1,60}$/u, "must be the name of a font");

const credit = z.object({
  what: z.string().min(1),
  author: z.string().min(1),
  source: z.url({ protocol: /^https$/ }),
  licence: z.string().min(1),
});

const schema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: z.string().min(1).max(60),
  colour: z.object({
    /** The page, and what lies on it. */
    ground: colour, sheet: colour,
    /** Words, and quieter words. */
    ink: colour, soft: colour,
    /** Frames, and the lines between rows. */
    line: colour, faint: colour,
    /** What is chosen or most important, and the words on it. */
    mark: colour, onMark: colour,
    /** "Only you can see this". */
    secret: colour,
  }),
  type: z.object({ text: font, title: font, size: z.number().min(13).max(24) }),
  /** `wobble`: how far a line strays from straight, as if drawn by hand. For square corners. */
  line: z.object({ width: z.number().min(1).max(6), wobble: z.number().min(0).max(8) }),
  corner: z.object({ kind: z.enum(["square", "round", "stepped", "cut"]), size: z.number().min(0).max(24) }),
  grid: z.enum(["dots", "lines", "none"]),
  /** `steps`: movement in jumps, like old games; null is smooth. */
  motion: z.object({ ms: z.number().min(0).max(1000), steps: z.number().int().min(1).max(60).nullable() }),
  credits: z.array(credit).min(1),
});

export type Style = z.infer<typeof schema>;
export type Credit = z.infer<typeof credit>;

export function parseStyle(data: unknown): { ok: true; style: Style } | { ok: false; reason: string } {
  const r = schema.safeParse(data);
  if (r.success) return { ok: true, style: r.data };
  const first = r.error.issues[0]!;
  return { ok: false, reason: `${first.path.join(".")}: ${first.message}` };
}
