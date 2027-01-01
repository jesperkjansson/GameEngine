import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { Button } from "./Button";

const meta = { component: Button, args: { children: "New campaign", onPress: fn() } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole("button");
    await expectHittable(button);
    await userEvent.click(button);
    await expect(args.onPress).toHaveBeenCalledTimes(1);
  },
};
export const Main: Story = { args: { kind: "main" } };
export const Quiet: Story = { args: { kind: "quiet" }, play: ({ canvas }) => expectHittable(canvas.getByRole("button")) };
export const Focused: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("button")).toHaveFocus();
    await expect(getComputedStyle(canvas.getByRole("button")).outlineStyle).toBe("solid");
    await userEvent.keyboard("{Enter}");
    await expect(args.onPress).toHaveBeenCalled();
  },
};
export const Disabled: Story = {
  args: { isDisabled: true },
  play: async ({ canvas }) => void (await expect(canvas.getByRole("button")).toBeDisabled()),
};
export const LongInANarrowPlace: Story = {
  args: { children: LONG },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Button {...args} /></div>,
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByTestId("box");
    await expectInside(within(box).getByRole("button"), box);
  },
};
