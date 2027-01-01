import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { LONG, expectHittable, expectInside } from "../testing";
import { Select } from "./Select";

const meta = { component: Select, args: { label: "Chapter", value: "a", options: [{ id: "a", label: "The storm" }, { id: "b", label: LONG }], onChange: fn() } } satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  play: async ({ canvas, args }) => {
    const select = canvas.getByLabelText("Chapter");
    await expectHittable(select);
    await userEvent.selectOptions(select, "b");
    await expect(args.onChange).toHaveBeenCalledWith("b");
  },
};
export const LongInANarrowPlace: Story = {
  args: { value: "b", hideLabel: true },
  render: (args) => <div data-testid="box" style={{ width: 240 }}><Select {...args} /></div>,
  play: async ({ canvas }) => expectInside(canvas.getByRole("combobox", { name: "Chapter" }), canvas.getByTestId("box")),
};
