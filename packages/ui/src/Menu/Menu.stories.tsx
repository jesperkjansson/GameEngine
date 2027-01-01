import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { expectHittable } from "../testing";
import { Menu } from "./Menu";

const rename = fn(), remove = fn();
const meta = {
  component: Menu,
  args: { label: "More", items: [{ id: "rename", label: "Rename", onAction: rename }, { id: "copy", label: "Copy", onAction: fn(), isDisabled: true }, { id: "remove", label: "Delete", onAction: remove }] },
} satisfies Meta<typeof Menu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { play: ({ canvas }) => expectHittable(canvas.getByRole("button", { name: "More" })) };
export const ByKeyboard: Story = {
  play: async ({ canvas }) => {
    remove.mockClear();
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Rename" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(remove).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(canvas.getByRole("button", { name: "More" })).toHaveFocus());
  },
};
export const Open: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "More" }));
    const item = await screen.findByRole("menuitem", { name: "Rename" });
    await expectHittable(item);
    // Outside the style's root it would lose every colour and font.
    await expect(item.closest("[data-style]")).toBe(canvasElement.querySelector("[data-style]"));
  },
};
