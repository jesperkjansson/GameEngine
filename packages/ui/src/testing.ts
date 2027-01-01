import { expect } from "storybook/test";

/** Sixty letters without a space: the longest word anyone will write. */
export const LONG = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogochxx";

export const onTouch = () => matchMedia("(pointer: coarse)").matches;

/** Big enough to hit: 24 px with a mouse, 44 px with a finger (WCAG 2.2). */
export async function expectHittable(el: Element) {
  const { width, height } = el.getBoundingClientRect();
  await expect(Math.round(Math.min(width, height))).toBeGreaterThanOrEqual(onTouch() ? 44 : 24);
}

export async function expectInside(el: Element, box: Element) {
  await expect(Math.floor(el.getBoundingClientRect().right)).toBeLessThanOrEqual(Math.ceil(box.getBoundingClientRect().right));
  await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
}
