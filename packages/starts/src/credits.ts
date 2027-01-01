import type { Table, TableCredit } from "./table";
import fantasy from "./tables/fantasy.json";
import horror from "./tables/horror.json";
import mystery from "./tables/mystery.json";
import space from "./tables/space.json";

/** Everyone whose lists the ideas are made from, once each. Apart from the rest, as it brings every table with it. */
export const CREDITS: TableCredit[] = [
  ...new Map(([fantasy, space, mystery, horror] as unknown as Table[]).flatMap((t) => t.credits).filter((c) => !c.own).map((c) => [c.what, c])).values(),
];
