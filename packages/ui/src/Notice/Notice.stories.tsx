import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { Notice } from "./Notice";

const meta = { component: Notice, args: { kind: "info", children: "Saved to a file." } } satisfies Meta<typeof Notice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = { play: async ({ canvas }) => void (await expect(canvas.getByRole("status")).toHaveTextContent("Saved to a file.")) };
export const Problem: Story = {
  args: { kind: "problem", children: "This campaign was changed in another tab.", actions: [{ label: "Load the newer one", onPress: fn() }, { label: "Keep mine as a copy", onPress: fn() }] },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("changed in another tab");
    await userEvent.click(canvas.getByRole("button", { name: "Load the newer one" }));
    await expect(args.actions![0]!.onPress).toHaveBeenCalledTimes(1);
  },
};
