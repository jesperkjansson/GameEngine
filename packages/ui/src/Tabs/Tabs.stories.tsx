import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { expectHittable } from "../testing";
import { Tabs, type TabsProps } from "./Tabs";

function Held(props: TabsProps) {
  const [selected, set] = useState(props.selected);
  return <Tabs {...props} selected={selected} onSelect={(id) => { set(id); props.onSelect(id); }}><p>{`The ${selected} page`}</p></Tabs>;
}
const items = [{ id: "story", label: "Story" }, { id: "people", label: "People and places" }, { id: "style", label: "Style" }];
const meta = { component: Tabs, render: (args) => <Held {...args} />, args: { label: "Parts of the campaign", items, selected: "story", onSelect: fn() } } satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Resting: Story = {
  play: async ({ canvas }) => {
    await expectHittable(canvas.getByRole("tab", { name: "Story" }));
    await expect(canvas.getByRole("tab", { name: "Story" })).toHaveAttribute("aria-selected", "true");
  },
};
export const ByKeyboard: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("tab", { name: "People and places" })).toHaveAttribute("aria-selected", "true");
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("The people page");
  },
};
export const InANarrowPlace: Story = {
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Held {...args} /></div>,
  play: async ({ canvas }) => void (await expect(canvas.getByTestId("box").scrollWidth).toBeLessThanOrEqual(240)),
};
