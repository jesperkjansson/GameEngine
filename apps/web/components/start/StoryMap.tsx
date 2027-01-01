import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { HelpCircle, Landmark, MapPin, Package, ScrollText, Search, Shield, User, Users, type LucideIcon } from "lucide-react";
import type { Sketch, Spot } from "@gme/starts";
import type { Style } from "@gme/styles";
import { cx, frame } from "@gme/ui";
import { t } from "@/lib/i18n";
import { line } from "@/lib/line";
import s from "./StoryMap.module.css";

/** Small enough to show much, and no smaller than can be read: the letters are 14 px. */
const SMALLEST = 0.86;
/** How far apart columns and rows are, and how large a card is. */
const COL = 250, ROW = 58, WIDTH = 190, HEIGHT = 52;
const EDGE = 20;
const SIGNS: Record<Spot["type"], LucideIcon> = { scene: Landmark, hero: Shield, person: User, place: MapPin, group: Users, clue: Search, item: Package, handout: ScrollText };

const place = (x: { col: number; row: number }) => ({ x: x.col * COL, y: x.row * ROW });
/** From one card to another: across from side to side, or straight down. */
function draw(a: Spot, b: Spot, style: Style): string {
  const [from, to] = a.col > b.col || (a.col === b.col && a.row > b.row) ? [b, a] : [a, b];
  const p = place(from), q = place(to);
  if (from.col === to.col) return `M${p.x + WIDTH / 2} ${p.y + HEIGHT}V${q.y}`;
  const start = { x: p.x + WIDTH, y: p.y + HEIGHT / 2 }, end = { x: q.x, y: q.y + HEIGHT / 2 };
  if (to.col - from.col <= 1) return line(start, end, style).d;
  // Past a whole column: straight on behind it, and turning only after it.
  const turn = { x: end.x - (COL - WIDTH), y: start.y };
  return line(start, turn, style).d + line(turn, end, style).d;
}

type Props = {
  sketch: Sketch;
  style: Style;
  /** The question being asked. What it's about is kept in the middle. */
  now?: number;
  /** All of it at once, if it can still be read then. */
  whole?: boolean;
  /** Keep the newest in view. */
  follow?: boolean;
  onPick: (spot: Spot) => void;
};

const isAbout = (x: Spot, question: number | undefined) => x.sources.some((s) => s.question === question);

/** The story so far. It scrolls as any page does, so fingers, wheels and keys work, and the browser moves it smoothly by itself. */
export function StoryMap({ sketch: { things, paths }, style, now, whole, follow, onPick }: Props) {
  const view = useRef<HTMLElement>(null);
  const [fitting, setFitting] = useState(1);
  const scale = whole ? fitting : 1;
  const all = useMemo(() => new Map(things.map((x) => [x.key, x])), [things]);
  const width = Math.max(...things.map((x) => place(x).x)) + WIDTH, height = Math.max(...things.map((x) => place(x).y)) + HEIGHT;

  useLayoutEffect(() => {
    if (!whole) return;
    // Hears the size at once, before anything is shown, and then each time it changes.
    const watch = new ResizeObserver(([seen]) => {
      const { width: w, height: h } = seen!.contentRect;
      setFitting(Math.min(1.2, Math.max(SMALLEST, Math.min((w - EDGE * 2) / width, (h - EDGE * 2) / height))));
    });
    watch.observe(view.current!);
    return () => watch.disconnect();
  }, [whole, width, height]);

  const visible = things.filter((x) => x.state !== "waiting");
  const asked = things.filter((x) => isAbout(x, now) && x.state !== "waiting");
  const middle = follow ? visible.slice(-1) : whole ? [] : asked.length ? asked : visible.slice(-1);
  const mean = (axis: "x" | "y") => (middle.length ? (middle.reduce((sum, x) => sum + place(x)[axis], 0) / middle.length) * scale : 0);
  const x = mean("x"), y = mean("y");
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = view.current!;
    // Without `whole` there is half a screen of room around, so this puts the card in the middle.
    const left = whole ? x + WIDTH / 2 - el.clientWidth / 2 : x, top = whole ? y + HEIGHT / 2 - el.clientHeight / 2 : y;
    el.scrollTo({ left, top, behavior: first.current || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    first.current = false;
  }, [x, y, whole]);

  return (
    <section ref={view} aria-label={t("start.map")} className={cx(s.view, whole && s.whole)}>
      <div className={s.room} style={{ width: width * scale, height: height * scale }}>
        <div className={s.plane} style={{ width, height, "--scale": scale } as CSSProperties}>
          <svg width={width} height={height} aria-hidden="true" className={s.paths}>
            {paths.map((p) => p.drawn && <path key={`${p.from} ${p.to}`} pathLength={1} data-type={p.type} d={draw(all.get(p.from)!, all.get(p.to)!, style)} />)}
          </svg>
          <ul className={s.things}>
            {visible.map((x) => <Thing key={x.key} spot={x} isNow={isAbout(x, now)} onPick={onPick} />)}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Thing({ spot, isNow, onPick }: { spot: Spot; isNow: boolean; onPick: (spot: Spot) => void }) {
  const isOpen = spot.state === "open", Sign = isOpen ? HelpCircle : SIGNS[spot.type];
  const { x, y } = place(spot);
  return (
    <li style={{ left: x, top: y, width: WIDTH, height: HEIGHT }}>
      <button
        type="button"
        className={cx(frame, s.card)}
        data-state={spot.state}
        data-now={isNow || undefined}
        data-scene={spot.type === "scene" || undefined}
        aria-label={`${spot.label}, ${t(isOpen ? "start.stillOpen" : `start.a.${spot.type}`)}`}
        // What no question is about can't be changed here.
        aria-disabled={!spot.sources.length || undefined}
        onClick={() => spot.sources.length && onPick(spot)}
      >
        {(isOpen || spot.type !== "scene") && <Sign aria-hidden className={s.sign} />}
        <span className={s.label}>{spot.label}</span>
      </button>
    </li>
  );
}
