import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { Clock, type ClockProps } from "./Clock";

function Live(args: ClockProps) {
  const [value, set] = useState(args.value);
  return <Clock {...args} value={value} onChange={(n) => { set(n); args.onChange(n); }} />;
}
const meta = { component: Clock, args: { label: "The storm", value: 2, most: 6, onChange: fn(), say: (n, most) => `${n} of ${most}` }, render: (args) => <Live {...args} /> } satisfies Meta<typeof Clock>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  play: async ({ canvas, canvasElement, args }) => {
    const clock = canvas.getByRole("slider", { name: "The storm" });
    await expectHittable(clock);
    await expect(clock).toHaveAttribute("aria-valuetext", "2 of 6");
    const parts = [...canvasElement.querySelectorAll("path")];
    await expect(parts).toHaveLength(6);
    await userEvent.click(parts[3]!);
    await expect(args.onChange).toHaveBeenLastCalledWith(4);
    await userEvent.click(parts[3]!);
    await expect(args.onChange).toHaveBeenLastCalledWith(3);
    clock.focus();
    await userEvent.keyboard("{End}");
    await expect(args.onChange).toHaveBeenLastCalledWith(6);
  },
};
export const OneWhole: Story = { args: { most: 1, value: 1 }, play: async ({ canvasElement }) => expect(canvasElement.querySelectorAll("path")).toHaveLength(1) };
export const LongInANarrowPlace: Story = {
  args: { label: LONG, most: 24 },
  render: (args) => <div data-testid="box" style={{ width: 120 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("slider"), canvas.getByTestId("box")),
};
export const Lined: Story = {
  args: { lined: true, label: LONG },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("slider"), canvas.getByTestId("box")),
};
