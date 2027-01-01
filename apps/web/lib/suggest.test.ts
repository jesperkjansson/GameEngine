import { expect, it } from "vitest";
import { addEntity, newCampaign } from "@gme/core";
import { choices } from "./suggest";

const c = addEntity(newCampaign("x"), "person", "Olav").campaign;
const news = (query: string) => choices(c, query).filter((x) => "create" in x).length;

it("offers someone new whose name begins like one there is", () => {
  expect(news("Olav Berg")).toBe(7);
  expect(news("Olav 2")).toBe(7);
  expect(news("Olavsen")).toBe(7);
});
it("lets a sentence go on after a whole name", () => {
  expect(choices(c, "Olav waits")).toEqual([]);
  expect(choices(addEntity(c, "person", "Olav Berg").campaign, "Olav Berg waits")).toEqual([]);
  expect(news("Olav")).toBe(0);
});
it("offers a person first and a hero last", () => expect(choices(c, "Ada").map((x) => x.key)).toEqual(["person", "place", "item", "group", "clue", "handout", "hero"]));
