import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { SuggestField, type SuggestFieldProps } from "./SuggestField";

const ALL = ["Strength", "Stealth", "Stealth, trained", "Level", LONG];
/** What begins like the last word before the cursor. */
const suggest: SuggestFieldProps["suggest"] = (before) => {
  const word = /\p{L}+$/u.exec(before)?.[0] ?? "";
  return word ? { from: before.length - word.length, options: ALL.filter((n) => n.toLowerCase().startsWith(word.toLowerCase())).map((text) => ({ text, note: "a name" })) } : { from: before.length, options: [] };
};
function Held(props: SuggestFieldProps) {
  const [value, set] = useState(props.value);
  return <SuggestField {...props} value={value} onChange={(v) => { set(v); props.onChange(v); }} />;
}
const meta = { component: SuggestField, render: (args) => <Held {...args} />, args: { label: "Formula", value: "", suggest, onChange: fn() } } satisfies Meta<typeof SuggestField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ByKeyboard: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole("combobox", { name: "Formula" });
    await userEvent.type(field, "1 + st");
    await expect(field).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getAllByRole("option")).toHaveLength(3);
    // Nothing is chosen until it's pointed at, so that Enter and Tab keep their meaning.
    await expect(field).not.toHaveAttribute("aria-activedescendant");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(canvas.getByRole("option", { selected: true })).toHaveTextContent("Stealth");
    await expect(field).toHaveAttribute("aria-activedescendant", canvas.getByRole("option", { selected: true }).id);
    await userEvent.keyboard("{Enter}");
    await expect(field).toHaveValue("1 + Stealth");
    await expect(canvas.queryByRole("listbox")).toBeNull();
    await userEvent.keyboard(" * 2");
    await expect(field).toHaveValue("1 + Stealth * 2");
  },
};
export const InTheMiddle: Story = {
  args: { value: "Level + 1" },
  play: async ({ canvas }) => {
    const field = canvas.getByRole<HTMLInputElement>("combobox");
    field.focus();
    field.setSelectionRange(0, 0);
    await userEvent.keyboard("str{ArrowDown}{Enter} - ");
    await expect(field).toHaveValue("Strength - Level + 1");
  },
};
export const ByPointer: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole("combobox");
    await userEvent.type(field, "le");
    await expectHittable(canvas.getByRole("option"));
    await userEvent.click(canvas.getByRole("option"));
    await expect(field).toHaveValue("Level");
    await expect(field).toHaveFocus();
  },
};
export const ClosedWithEscape: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("combobox"), "st{Escape}");
    await expect(canvas.queryByRole("listbox")).toBeNull();
    await userEvent.keyboard("r");
    await expect(canvas.getAllByRole("option")).toHaveLength(1);
    await userEvent.tab();
    await expect(canvas.queryByRole("listbox")).toBeNull();
  },
};
export const WithAMistake: Story = {
  args: { value: "Strenght", error: 'There is nothing called "Strenght". Did you mean Strength?', hint: "For Ingrid: 14" },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("combobox");
    await expect(field).toBeInvalid();
    await expect(field).toHaveAccessibleDescription(/Did you mean Strength/);
  },
};
export const LongInANarrowPlace: Story = {
  args: { value: "" },
  render: (args) => <div data-testid="box" style={{ width: 200, height: 160 }}><Held {...args} /></div>,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("combobox"), "llan");
    await expectInside(canvas.getByRole("option"), canvas.getByTestId("box"));
  },
};
