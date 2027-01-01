import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { Checks, type ChecksProps } from "./Checks";

function Live(args: ChecksProps) {
  const [chosen, set] = useState(args.chosen);
  return <Checks {...args} chosen={chosen} onChange={(n) => { set(n); args.onChange(n); }} />;
}
const meta = { component: Checks, args: { label: "Conditions", options: ["Blinded", "Prone", "Stunned"], chosen: [1], onChange: fn() }, render: (args) => <Live {...args} /> } satisfies Meta<typeof Checks>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("group", { name: "Conditions" })).toBeVisible();
    for (const box of canvas.getAllByRole("checkbox")) await expectHittable(box.closest("label")!);
    await userEvent.click(canvas.getByRole("checkbox", { name: "Blinded" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([0, 1]);
    canvas.getByRole("checkbox", { name: "Prone" }).focus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith([0]);
  },
};
export const LongInANarrowPlace: Story = {
  args: { options: [LONG, "Prone"] },
  render: (args) => <div data-testid="box" style={{ width: 200 }}><Live {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("group"), canvas.getByTestId("box")),
};
