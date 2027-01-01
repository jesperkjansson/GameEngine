import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Frame } from "./Frame";

const meta = { component: Frame, args: { children: <p style={{ margin: 16 }}>What the frame holds.</p> } } satisfies Meta<typeof Frame>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Resting: Story = {};
export const Selected: Story = { args: { selected: true } };
export const AsASection: Story = { args: { as: "section", "aria-label": "Notes" }, play: async ({ canvas }) => void (await expect(canvas.getByRole("region", { name: "Notes" })).toBeVisible()) };
/** A chosen frame doesn't make the frames inside it look chosen. */
export const OneInAnother: Story = {
  args: { selected: true, children: <div style={{ padding: 16 }}><Frame><p style={{ margin: 16 }}>Inside</p></Frame></div> },
  play: async ({ canvasElement }) => {
    const [outer, inner] = [...canvasElement.querySelectorAll("[data-frame]")];
    const line = (el: Element) => getComputedStyle(el).paddingTop;
    await expect(parseFloat(line(outer!))).toBeGreaterThan(parseFloat(line(inner!)));
  },
};
