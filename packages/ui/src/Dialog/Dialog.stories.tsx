import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { Button } from "../Button/Button";
import { LONG } from "../testing";
import { Dialog } from "./Dialog";

const onDelete = fn();
function Held({ title, text }: { title: string; text: string }) {
  const [open, set] = useState(false);
  const close = () => set(false);
  return (
    <>
      <Button onPress={() => set(true)}>Delete campaign</Button>
      <Dialog title={title} isOpen={open} onClose={close} actions={<><Button onPress={close}>Keep it</Button><Button kind="main" onPress={onDelete}>Delete</Button></>}>{text}</Dialog>
    </>
  );
}
const meta = { component: Held, args: { title: "Delete The Skarv light?", text: "It can't be brought back, unless you've saved it to a file." } } satisfies Meta<typeof Held>;
export default meta;
type Story = StoryObj<typeof meta>;

const open = async (canvas: { getByRole: typeof screen.getByRole }) => {
  await userEvent.click(canvas.getByRole("button", { name: "Delete campaign" }));
  return screen.findByRole("dialog");
};
export const Open: Story = { play: async ({ canvas }) => void (await expect(await open(canvas)).toHaveAccessibleName("Delete The Skarv light?")) };
export const KeepsFocus: Story = {
  play: async ({ canvas }) => {
    const dialog = await open(canvas);
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    await expect(screen.getByRole("button", { name: "Keep it" })).toHaveFocus();
    // The page behind is out of reach, by keyboard, mouse and screen reader alike.
    const behind = canvas.getByRole("button", { name: "Delete campaign", hidden: true });
    behind.focus();
    await expect(behind).not.toHaveFocus();
    dialog.dispatchEvent(new Event("cancel", { cancelable: true })); // what the browser sends for Escape
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(canvas.getByRole("button", { name: "Delete campaign" })).toHaveFocus());
  },
};
export const LongText: Story = {
  args: { title: LONG, text: `${LONG} `.repeat(40) },
  play: async ({ canvas }) => {
    const box = (await open(canvas)).getBoundingClientRect();
    await expect(box.left).toBeGreaterThanOrEqual(0);
    await expect(box.right).toBeLessThanOrEqual(innerWidth);
    await expect(box.bottom).toBeLessThanOrEqual(innerHeight);
    await expect(screen.getByRole("button", { name: "Keep it" }).getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  },
};
