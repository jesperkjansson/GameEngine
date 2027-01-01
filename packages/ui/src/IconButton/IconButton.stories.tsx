import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { expectHittable } from "../testing";
import { IconButton } from "./IconButton";

const icon = <svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14" /></svg>;
const meta = { component: IconButton, args: { label: "Add a scene", icon, onPress: fn() } } satisfies Meta<typeof IconButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Add a scene" });
    await expectHittable(button);
    await expect(button.querySelector("svg")!.closest("[aria-hidden]")).not.toBeNull();
  },
};
export const Disabled: Story = { args: { isDisabled: true } };
export const On: Story = { args: { label: "Bold", pressed: true }, play: async ({ canvas }) => void (await expect(canvas.getByRole("button", { pressed: true })).toBeVisible()) };
