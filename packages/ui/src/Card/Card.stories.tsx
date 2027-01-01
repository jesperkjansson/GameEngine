import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectInside } from "../testing";
import { Card } from "./Card";

const meta = { component: Card, args: { title: "Washed ashore", text: "The light is out, and the boat is gone.", footer: "2 people, 1 secret" } } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Resting: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Pressable: Story = {
  args: { onPress: fn() },
  play: async ({ canvas, args }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: /Washed ashore/ })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};
export const LongInANarrowPlace: Story = {
  args: { title: LONG, text: LONG, footer: LONG },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Card {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByTestId("box").firstElementChild!, canvas.getByTestId("box")),
};
