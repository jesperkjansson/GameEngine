import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside, onTouch } from "../testing";
import { TextField, type TextFieldProps } from "./TextField";

function Held(props: TextFieldProps) {
  const [value, set] = useState(props.value);
  return <TextField {...props} value={value} onChange={(v) => { set(v); props.onChange(v); }} />;
}
const meta = { component: TextField, render: (args) => <Held {...args} />, args: { label: "Name", value: "", onChange: fn() } } satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Resting: Story = {
  args: { value: "The Skarv light" },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Name");
    await expectHittable(input);
    // A phone zooms the whole page in when a field's letters are smaller than this.
    if (onTouch()) await expect(parseFloat(getComputedStyle(input).fontSize)).toBeGreaterThanOrEqual(16);
  },
};
export const Writing: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "Skarv");
    await expect(canvas.getByLabelText("Name")).toHaveValue("Skarv");
    await expect(args.onChange).toHaveBeenLastCalledWith("Skarv");
  },
};
export const Multiline: Story = { args: { multiline: true, value: "One line\nand another" }, play: async ({ canvas }) => void (await expect(canvas.getByLabelText("Name").tagName).toBe("TEXTAREA")) };
export const Title: Story = { args: { look: "title", hideLabel: true, value: "Washed ashore" }, play: async ({ canvas }) => void (await expect(canvas.getByRole("textbox", { name: "Name" })).toBeVisible()) };
export const WithAnError: Story = {
  args: { error: "A campaign needs a name." },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Name")).toBeInvalid();
    await expect(canvas.getByLabelText("Name")).toHaveAccessibleDescription("A campaign needs a name.");
  },
};
export const Disabled: Story = { args: { isDisabled: true, value: "Can't be changed" } };
export const LongInANarrowPlace: Story = {
  args: { value: LONG, multiline: true },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Held {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByLabelText("Name"), canvas.getByTestId("box")),
};
