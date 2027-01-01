import en from "./messages/en.json";

export type MessageKey = keyof typeof en;
/** Messages that come in one and many, such as `count.scene`. */
type Counted = { [K in MessageKey]: K extends `${infer Base}.one` ? Base : never }[MessageKey];

/** Every word the app shows goes through here, so a translation is one more file. */
export function t(key: MessageKey, vars: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

/** A line about a look. A style someone else made has none. */
export const styleAbout = (id: string): string | undefined => (Object.hasOwn(en, `style.${id}`) ? t(`style.${id}` as MessageKey) : undefined);

const plural = new Intl.PluralRules("en");
export function tn(key: Counted, n: number): string {
  return t(`${key}.${plural.select(n) === "one" ? "one" : "other"}` as MessageKey, { n });
}
export const list = (parts: string[]) => parts.join(", ");
