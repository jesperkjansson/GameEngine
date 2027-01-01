import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { NumberField, type NumberFieldProps } from "./NumberField";

function Live(args: NumberFieldProps) {
  const [value, set] = useState(args.value);
  return <NumberField {...args} value={value} onChange={(n) => { set(n); args.onChange(n); }} />;
}
const meta = { component: NumberField, args: { label: "Strength", value: 14, onChange: fn() }, render: (args) => <Live {...args} /> } satisfies Meta<typeof NumberField>;
export default meta;
type Story = StoryObj<typeof meta>;
const field = (canvas: { getByRole: (role: string, o: { name: string }) => HTMLElement }, name = "Strength") => canvas.getByRole("spinbutton", { name }) as HTMLInputElement;

export const Plain: Story = {
  play: async ({ canvas, canvasElement, args }) => {
    const buttons = [...canvasElement.querySelectorAll("button")];
    for (const b of buttons) await expectHittable(b);
    await userEvent.click(buttons[1]!);
    await expect(args.onChange).toHaveBeenLastCalledWith(15);
    await userEvent.click(buttons[0]!);
    await userEvent.click(buttons[0]!);
    await expect(field(canvas).value).toBe("13");
  },
};
export const Typed: Story = {
  args: { least: 1, most: 20 },
  play: async ({ canvas, args }) => {
    const input = field(canvas);
    await userEvent.clear(input);
    await expect(args.onChange).not.toHaveBeenCalled(); // halfway through isn't a number yet
    await userEvent.type(input, "18");
    await expect(args.onChange).toHaveBeenLastCalledWith(18);
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}");
    await expect(input.value).toBe("20");
    await userEvent.clear(input);
    await userEvent.type(input, "99");
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(20);
    await expect(input.value).toBe("20");
    await userEvent.clear(input);
    await userEvent.type(input, "many");
    await userEvent.tab();
    await expect(input.value).toBe("20");
  },
};
/** The least is above what is typed first: 1 on the way to 12 isn't made into 10. */
export const OnTheWay: Story = {
  args: { least: 10, most: 20 },
  play: async ({ canvas, args }) => {
    await userEvent.clear(field(canvas));
    await userEvent.type(field(canvas), "12");
    await expect(field(canvas).value).toBe("12");
    await expect(args.onChange).toHaveBeenLastCalledWith(12);
  },
};
export const Fractions: Story = {
  args: { value: 1.1 },
  play: async ({ canvas }) => {
    await userEvent.type(field(canvas), "{ArrowDown}");
    await expect(field(canvas).value).toBe("0.1");
  },
};
export const Signed: Story = {
  args: { label: "Skill", signed: true, value: 3, word: "Good", least: -4 },
  play: async ({ canvas }) => {
    const input = field(canvas, "Skill");
    await expect(input.value).toBe("+3");
    await expect(input).toHaveAttribute("aria-valuetext", "+3, Good");
    await expect(canvas.getByText("Good")).toBeVisible();
    await userEvent.clear(input);
    await userEvent.type(input, "-2{Enter}");
    await expect(input.value).toBe("−2");
  },
};
export const LongInANarrowPlace: Story = {
  args: { label: LONG, word: LONG },
  render: (args) => <div data-testid="box" style={{ width: 160 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(field(canvas, LONG).parentElement!, canvas.getByTestId("box")),
};
export const Lined: Story = {
  args: { lined: true, label: LONG, signed: true, word: "Good" },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("spinbutton"), canvas.getByTestId("box")),
};
