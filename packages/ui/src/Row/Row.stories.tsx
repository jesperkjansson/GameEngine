import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { Button } from "../Button/Button";
import { LONG, expectHittable, expectInside } from "../testing";
import { Row } from "./Row";

const meta = { component: Row, args: { title: "Ingrid Moe", note: "Keeper of the light" } } satisfies Meta<typeof Row>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Resting: Story = {};
export const Pressable: Story = {
  args: { onPress: fn(), actions: <Button kind="quiet" onPress={fn()}>Remove</Button> },
  play: async ({ canvas, args }) => {
    const row = canvas.getByRole("button", { name: /Ingrid Moe/ });
    await expectHittable(row);
    await userEvent.click(canvas.getByRole("button", { name: "Remove" }));
    await expect(args.onPress).not.toHaveBeenCalled();
    await userEvent.click(row);
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};
export const Current: Story = { args: { onPress: fn(), selected: true }, play: async ({ canvas }) => void (await expect(canvas.getByRole("button")).toHaveAttribute("aria-current", "true")) };
export const LongInANarrowPlace: Story = {
  args: { title: LONG, note: LONG, onPress: fn() },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Row {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("button"), canvas.getByTestId("box")),
};
