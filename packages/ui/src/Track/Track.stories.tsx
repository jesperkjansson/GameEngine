import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { Track, type TrackProps } from "./Track";

function Live(args: TrackProps) {
  const [value, set] = useState(args.value);
  return <Track {...args} value={value} onChange={(n) => { set(n); args.onChange(n); }} />;
}
const meta = { component: Track, args: { label: "Health", value: 3, least: 0, most: 5, onChange: fn(), say: (n, most) => `${n} of ${most}` }, render: (args) => <Live {...args} /> } satisfies Meta<typeof Track>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Boxes: Story = {
  play: async ({ canvas, canvasElement, args }) => {
    const track = canvas.getByRole("slider", { name: "Health" });
    await expect(track).toHaveAttribute("aria-valuetext", "3 of 5");
    const boxes = [...canvasElement.querySelectorAll("[data-box]")];
    await expect(boxes).toHaveLength(5);
    for (const b of boxes) await expectHittable(b);
    await userEvent.click(boxes[4]!);
    await expect(args.onChange).toHaveBeenLastCalledWith(5);
    await userEvent.click(boxes[4]!); // the last one filled: empties it
    await expect(args.onChange).toHaveBeenLastCalledWith(4);
    await userEvent.click(boxes[0]!);
    await userEvent.click(boxes[0]!);
    await expect(args.onChange).toHaveBeenLastCalledWith(0);
  },
};
export const ByKeys: Story = {
  play: async ({ canvas, args }) => {
    canvas.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowUp}{ArrowUp}");
    await expect(args.onChange).toHaveBeenLastCalledWith(5);
    await expect(args.onChange).toHaveBeenCalledTimes(2); // no further than the end
    await userEvent.keyboard("{Home}");
    await expect(args.onChange).toHaveBeenLastCalledWith(0);
    await userEvent.keyboard("{End}{ArrowLeft}");
    await expect(args.onChange).toHaveBeenLastCalledWith(4);
  },
};
export const Line: Story = {
  args: { label: "Momentum", look: "line", least: -6, most: 10, value: 2 },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("spinbutton", { name: "Momentum" }) as HTMLInputElement;
    await expect(field.value).toBe("+2");
    await userEvent.type(field, "{ArrowDown}{ArrowDown}{ArrowDown}");
    await expect(field.value).toBe("−1");
  },
};
export const TooManyForBoxes: Story = {
  args: { label: "Hit points", most: 87, value: 60 },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelectorAll("[data-box]")).toHaveLength(0);
    await expect(canvas.getByRole("spinbutton", { name: "Hit points" })).toHaveValue("60");
    await expect(canvas.getByText("/ 87")).toBeVisible();
  },
};
export const LongInANarrowPlace: Story = {
  args: { label: LONG, most: 20 },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("slider"), canvas.getByTestId("box")),
};
export const Lined: Story = {
  args: { lined: true, label: LONG },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("slider"), canvas.getByTestId("box")),
};
export const SeveralTicksToABox: Story = {
  args: { label: "Vow", most: 40, each: 4, value: 5, say: (n, most) => `${n} of ${most} ticks` },
  play: async ({ canvas, canvasElement, args }) => {
    const track = canvas.getByRole("slider", { name: "Vow" });
    await expect(track).toHaveAttribute("aria-valuetext", "5 of 40 ticks");
    const boxes = [...canvasElement.querySelectorAll<HTMLElement>("[data-box]")];
    await expect(boxes).toHaveLength(10);
    await expect(boxes.slice(0, 3).map((b) => b.dataset["ticks"])).toEqual(["4", "1", undefined]);
    await userEvent.click(boxes[1]!); // one that's begun is filled
    await expect(args.onChange).toHaveBeenLastCalledWith(8);
    await userEvent.click(boxes[1]!); // and emptied again
    await expect(args.onChange).toHaveBeenLastCalledWith(4);
    const [less, more] = canvasElement.querySelectorAll("button");
    await expectHittable(more!);
    await userEvent.click(more!);
    await expect(args.onChange).toHaveBeenLastCalledWith(5);
    await userEvent.click(less!);
    await userEvent.click(less!);
    await expect(args.onChange).toHaveBeenLastCalledWith(3);
    track.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(args.onChange).toHaveBeenLastCalledWith(5);
  },
};
export const SeveralTicksInANarrowPlace: Story = {
  args: { label: LONG, most: 40, each: 4, value: 7 },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Live {...args} /></div>,
  play: async ({ canvas, canvasElement }) => { expectInside(canvas.getByRole("slider"), canvas.getByTestId("box")); for (const b of canvasElement.querySelectorAll("button")) expectInside(b, canvas.getByTestId("box")); },
};
