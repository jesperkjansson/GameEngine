/**
 * The sums of a rule set. A formula can add, compare and choose, and nothing
 * else: no loops, no way out, so one from a stranger is as safe as a number.
 *
 * In a file a part is `{id}`; on the page people read and write its name.
 */

export type Fn = "least" | "most" | "up" | "down" | "highest" | "lowest" | "sum" | "count" | "if" | "given";
type Binary = "or" | "and" | "<" | "<=" | ">" | ">=" | "=" | "<>" | "+" | "-" | "*" | "/";
export type Tree = ["number", number] | ["part", string] | ["minus" | "not", Tree] | [Binary, Tree, Tree] | ["call", Fn, Tree[]];

export type Names = { id: string; name: string }[];
export type Problem =
  | { type: "unknown"; word: string; like?: string }
  | { type: "unexpected"; word: string }
  | { type: "arguments"; fn: Fn }
  | { type: "unfinished" | "bracket" | "too-long" | "too-deep" };
/** `steps`: how far in its innermost part lies. */
export type Parsed = { ok: true; tree: Tree; steps: number } | { ok: false; at: number; problem: Problem };

/** What a part has: a number, many (a list's column, a pool of dice), or nothing. */
export type Got = number | number[] | null;
export type Why = "nothing" | "divided" | "not-a-number" | "too-large" | "too-long";
export type Worked = { ok: true; value: number } | { ok: false; why: Why };

const LONGEST = 20_000, MOST_PIECES = 200, DEEPEST = 20, LARGEST = 1e6;
/** How many things each is given. */
const FUNCTIONS = new Map<string, [least: number, most: number]>([
  ["least", [1, 50]], ["most", [1, 50]], ["up", [1, 1]], ["down", [1, 1]], ["if", [3, 3]],
  ["highest", [1, 1]], ["lowest", [1, 1]], ["sum", [1, 1]], ["count", [1, 2]], ["given", [1, 1]],
]);
/** These look at a part itself, not at a number. */
const OF_A_PART = new Set<Fn>(["highest", "lowest", "sum", "count", "given"]);
const LEVEL = { or: 1, and: 2, not: 3, "<": 4, "<=": 4, ">": 4, ">=": 4, "=": 4, "<>": 4, "+": 5, "-": 5, "*": 6, "/": 6, minus: 7 } as const;
const COMPARE = 4, WORD = /[\p{L}\p{M}_][\p{L}\p{M}\p{N}_']*/uy, NUMBER = /\d+(?:\.\d+)?|\.\d+/y, ID = /\{([^{}\s]+)\}/y;
const LETTER = /[\p{L}\p{M}\p{N}_]/u;

class Stop extends Error {
  constructor(readonly at: number, readonly problem: Problem) { super(problem.type); }
}

export function parse(text: string, names: Names = []): Parsed {
  if (text.length > LONGEST) return { ok: false, at: 0, problem: { type: "too-long" } };
  try {
    const tree = read(text, names);
    return { ok: true, tree, steps: stepsIn(tree) };
  } catch (e) {
    if (e instanceof Stop) return { ok: false, at: e.at, problem: e.problem };
    throw e;
  }
}

const stepsIn = (tree: Tree): number => 1 + Math.max(0, ...(tree[0] === "call" ? tree[2] : tree.slice(1).filter((t): t is Tree => Array.isArray(t))).map(stepsIn));

function read(text: string, all: Names): Tree {
  const names = all.filter((n) => /\p{L}/u.test(n.name)).toSorted((a, b) => b.name.length - a.name.length);
  let at = 0, pieces = 0, depth = 0;

  const space = () => { while (/\s/.test(text[at] ?? "")) at++; };
  const match = (pattern: RegExp) => { pattern.lastIndex = at; return pattern.exec(text); };
  const wordHere = () => match(WORD)?.[0] ?? "";
  const unexpected = (): never => {
    if (at >= text.length) throw new Stop(at, { type: "unfinished" });
    throw new Stop(at, { type: "unexpected", word: wordHere() || match(NUMBER)?.[0] || [...text.slice(at, at + 2)][0]! });
  };
  const made = (tree: Tree): Tree => {
    if (++pieces > MOST_PIECES) throw new Stop(at, { type: "too-long" });
    return tree;
  };
  const deeper = (inside: () => Tree): Tree => {
    if (++depth > DEEPEST) throw new Stop(at, { type: "too-deep" });
    const tree = inside();
    depth--;
    return tree;
  };
  /** Takes a sign or a word such as `and`, if it's next. */
  const take = (sign: string): boolean => {
    space();
    if (text.slice(at, at + sign.length).toLowerCase() !== sign) return false;
    if (/[a-z]/.test(sign) && LETTER.test(text[at + sign.length] ?? "")) return false;
    at += sign.length;
    return true;
  };
  const nameHere = (): { id: string; name: string } | undefined =>
    names.find(({ name }) => {
      const end = at + name.length;
      return text.slice(at, end).toLowerCase() === name.toLowerCase() && !(LETTER.test(name.at(-1) ?? "") && LETTER.test(text[end] ?? ""));
    });
  const isCall = (end: number) => /^\s*\(/.test(text.slice(end, end + 20));

  const left = (signs: Binary[], next: () => Tree): Tree => {
    let tree = next();
    for (let sign; (sign = signs.find(take)); ) tree = made([sign, tree, next()]);
    return tree;
  };
  const any = (): Tree => left(["or"], () => left(["and"], negated));
  const negated = (): Tree => {
    space();
    // A part may be called "Not". In front of something else it can only be the word.
    const name = nameHere();
    const isWord = !name || name.name.toLowerCase() === "not" && /^not\s*(?![\s]|and\b|or\b)[\p{L}\p{N}{(]/iu.test(text.slice(at, at + 200));
    return isWord && take("not") ? made(["not", deeper(negated)]) : compared();
  };
  const sum = (): Tree => left(["+", "-"], () => left(["*", "/"], signed));
  const compared = (): Tree => {
    const first = sum();
    const sign = (["<=", "<>", "<", ">=", ">", "="] as const).find(take);
    return sign ? made([sign, first, sum()]) : first;
  };
  const signed = (): Tree => (take("-") ? made(["minus", deeper(signed)]) : one());

  const one = (): Tree => {
    space();
    const name = nameHere(), word = wordHere();
    if (name && !(FUNCTIONS.has(name.name.toLowerCase()) && isCall(at + name.name.length))) {
      at += name.name.length;
      return made(["part", name.id]);
    }
    const id = match(ID);
    if (id) {
      at += id[0].length;
      return made(["part", id[1]!]);
    }
    const number = match(NUMBER);
    if (number) {
      at += number[0].length;
      return made(["number", Math.min(1e15, Math.round(Number(number[0]) * 1e6) / 1e6)]);
    }
    if (take("(")) {
      const tree = deeper(any);
      if (!take(")")) closing();
      return tree;
    }
    const lower = word.toLowerCase();
    if (FUNCTIONS.has(lower)) return call(lower as Fn);
    if (word && lower !== "and" && lower !== "or" && lower !== "not") throw new Stop(at, { type: "unknown", ...nearest(text, at, word, names) });
    return unexpected();
  };
  const closing = () => {
    space();
    if (at >= text.length) throw new Stop(at, { type: "bracket" });
    unexpected();
  };
  const call = (fn: Fn): Tree => {
    const from = at, [least, most] = FUNCTIONS.get(fn)!;
    at += fn.length;
    if (!take("(")) throw new Stop(from, { type: "arguments", fn });
    const given: Tree[] = [];
    do given.push(deeper(any)); while (take(","));
    if (!take(")")) closing();
    if (given.length < least || given.length > most || (OF_A_PART.has(fn) && given[0]![0] !== "part")) throw new Stop(from, { type: "arguments", fn });
    return made(["call", fn, given]);
  };

  const tree = any();
  space();
  if (at < text.length) unexpected();
  return tree;
}

/** The word that isn't known and, if there's one nearly like it, the name that was probably meant. */
function nearest(text: string, at: number, word: string, names: Names): { word: string; like?: string } {
  let best: { word: string; like?: string } = { word }, least = 3;
  for (const name of [...names.map((n) => n.name), ...FUNCTIONS.keys()]) {
    const words = name.split(/\s+/).length;
    const written = new RegExp(`^\\S+(?:\\s+\\S+){${words - 1}}`).exec(text.slice(at, at + 200))?.[0].replace(/[),]+$/, "") ?? word;
    const from = words === 1 ? word : written;
    const far = distance(from.toLowerCase(), name.toLowerCase());
    if (far < least && far < name.length / 2) [best, least] = [{ word: from, like: name }, far];
  }
  return best;
}

/** How many letters to add, take away, change or swap with the next. */
function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let k = 1; k <= b.length; k++) {
      const same = a[i - 1] === b[k - 1];
      row[k] = Math.min(last[k]! + 1, row[k - 1]! + 1, last[k - 1]! + (same ? 0 : 1));
      if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) row[k] = Math.min(row[k]!, before[k - 2]! + 1);
    }
    [before, last] = [last, row];
  }
  return last[b.length]!;
}

/** The formula as text: with ids for a file, or with the names people see. */
export function write(tree: Tree, names?: Names): string {
  if (!names) return text(tree, (id) => `{${id}}`);
  const byId = new Map(names.map((n) => [n.id, n.name]));
  const named = text(tree, (id) => byId.get(id) || `{${id}}`);
  // Two parts with one name, or one called "Not": then ids, which can't be misread.
  const back = parse(named, names);
  return back.ok && write(back.tree) === write(tree) ? named : write(tree);
}

function text(tree: Tree, part: (id: string) => string, above = 0): string {
  const inside = (t: Tree, level: number) => text(t, part, level);
  switch (tree[0]) {
    case "number": return String(tree[1]);
    case "part": return part(tree[1]);
    case "call": return `${tree[1]}(${tree[2].map((t) => inside(t, 0)).join(", ")})`;
  }
  const level = LEVEL[tree[0]];
  const out =
    tree[0] === "minus" ? `-${inside(tree[1], level)}`
    : tree[0] === "not" ? `not ${inside(tree[1], level)}`
    : `${inside(tree[1], level === COMPARE ? level + 1 : level)} ${tree[0]} ${inside((tree as [Binary, Tree, Tree])[2], level + 1)}`;
  return level < above ? `(${out})` : out;
}

/** The parts it asks for, each once. */
export function uses(tree: Tree): string[] {
  const found = new Set<string>();
  const look = (t: Tree): void => {
    if (t[0] === "part") found.add(t[1]);
    else if (t[0] === "call") t[2].forEach(look);
    else for (const inside of t.slice(1)) if (Array.isArray(inside)) look(inside as Tree);
  };
  look(tree);
  return [...found];
}

class Cannot extends Error {
  constructor(readonly why: Why) { super(why); }
}
/** Sums with fractions are a hair off; this is more than the hair. */
const HAIR = 1e-9;

export function work(tree: Tree, get: (id: string) => Got): Worked {
  try {
    return { ok: true, value: Number(out(tree, get).toFixed(9)) || 0 };
  } catch (e) {
    if (e instanceof Cannot) return { ok: false, why: e.why };
    throw e;
  }
}

function out(tree: Tree, get: (id: string) => Got): number {
  const n = (t: Tree) => out(t, get);
  const held = (value: number) => {
    if (!Number.isFinite(value)) throw new Cannot("not-a-number");
    if (Math.abs(value) > LARGEST) throw new Cannot("too-large");
    return value;
  };
  switch (tree[0]) {
    case "number": return tree[1];
    case "part": {
      const got = get(tree[1]);
      if (got === null) throw new Cannot("nothing");
      if (Array.isArray(got)) throw new Cannot("not-a-number");
      return held(got);
    }
    case "minus": return -n(tree[1]);
    case "not": return n(tree[1]) ? 0 : 1;
    case "and": return n(tree[1]) && n(tree[2]) ? 1 : 0;
    case "or": return n(tree[1]) || n(tree[2]) ? 1 : 0;
    case "call": return held(call(tree[1], tree[2], get));
  }
  const a = n(tree[1]), b = n(tree[2]), same = Math.abs(a - b) < HAIR;
  switch (tree[0]) {
    case "+": return held(a + b);
    case "-": return held(a - b);
    case "*": return held(a * b);
    case "/":
      if (b === 0) throw new Cannot("divided");
      return held(a / b);
    case "=": return same ? 1 : 0;
    case "<>": return same ? 0 : 1;
    case "<": return a < b && !same ? 1 : 0;
    case ">": return a > b && !same ? 1 : 0;
    case "<=": return a < b || same ? 1 : 0;
    case ">=": return a > b || same ? 1 : 0;
  }
}

function call(fn: Fn, given: Tree[], get: (id: string) => Got): number {
  const n = (i: number) => out(given[i]!, get);
  switch (fn) {
    case "if": return n(0) ? n(1) : n(2);
    case "least": return Math.min(...given.map((_, i) => n(i)));
    case "most": return Math.max(...given.map((_, i) => n(i)));
    case "down": return Math.floor(n(0) + HAIR);
    case "up": return Math.ceil(n(0) - HAIR);
  }
  const got = get(given[0]![1] as string);
  if (fn === "given") return got === null ? 0 : 1;
  if (got === null) throw new Cannot("nothing");
  const all = Array.isArray(got) ? got : [got];
  if (fn === "sum") return all.reduce((a, b) => a + b, 0);
  if (fn === "count") {
    if (given.length === 1) return all.length;
    const wanted = n(1);
    return all.filter((x) => Math.abs(x - wanted) < HAIR).length;
  }
  if (all.length === 0) throw new Cannot("nothing");
  return fn === "highest" ? all.reduce((a, b) => Math.max(a, b)) : all.reduce((a, b) => Math.min(a, b));
}
