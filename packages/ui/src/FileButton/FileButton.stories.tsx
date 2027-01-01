import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { expectHittable } from "../testing";
import { FileButton } from "./FileButton";

const meta = { component: FileButton, args: { children: "Open a file", accept: ".json", onFile: fn() } } satisfies Meta<typeof FileButton>;
export default meta;

export const Plain: StoryObj<typeof meta> = {
  play: async ({ canvas, args }) => {
    const input = canvas.getByLabelText("Open a file");
    await expectHittable(input.closest("label")!);
    await userEvent.tab();
    await expect(input).toHaveFocus();
    const file = new File(["{}"], "x.json");
    await userEvent.upload(input, file);
    await userEvent.upload(input, file);
    await expect(args.onFile).toHaveBeenCalledTimes(2);
  },
};
