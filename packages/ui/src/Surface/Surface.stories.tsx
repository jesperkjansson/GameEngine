import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { styleById } from "@gme/styles";
import { Button, Card, StyleRoot, Surface } from "..";

const meta = { component: Surface, args: { kind: "paper", children: <p style={{ margin: 24 }}>Smoke rises from every door but one.</p> } } satisfies Meta<typeof Surface>;
export default meta;
type Story = StoryObj<typeof meta>;

const value = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();
const ink = (el: Element) => value(el, "--gme-ink");

export const Paper: Story = {};
export const Tile: Story = { args: { kind: "tile" } };

/** Words have the colours of what they lie on, however deep that is. */
export const OneOnAnother: Story = {
  render: () => (
    <div data-testid="table">
      <p data-testid="on-table">On the table</p>
      <Surface kind="paper" style={{ padding: 32 }}>
        <p data-testid="on-paper">On paper</p>
        <Surface kind="tile" style={{ padding: 16 }}><p data-testid="on-tile">On a tile</p></Surface>
        <Surface kind="card" style={{ padding: 16 }}><p data-testid="on-card">On a card</p></Surface>
      </Surface>
    </div>
  ),
  play: async ({ canvas }) => {
    const root = canvas.getByTestId("table").closest("[data-style]")!;
    const colour = (id: string) => getComputedStyle(canvas.getByTestId(id)).color;
    await expect(ink(canvas.getByTestId("on-table"))).toBe(value(root, "--gme-table-ink"));
    await expect(ink(canvas.getByTestId("on-paper"))).toBe(value(root, "--gme-paper-ink"));
    await expect(ink(canvas.getByTestId("on-tile"))).toBe(value(root, "--gme-table-ink"));
    await expect(ink(canvas.getByTestId("on-card"))).toBe(value(root, "--gme-paper-ink"));
    await expect(colour("on-tile")).toBe(colour("on-table"));
    await expect(colour("on-card")).toBe(colour("on-paper"));
  },
};

/** An odd width, and bigger than the picture: the sheet's colour lies under it, so no gap can show the table. */
export const OddSizes: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
      <span data-testid="sheet" style={{ background: "var(--gme-paper-sheet)" }} />
      {[101.5, 241.5, 333.3].map((width) => <div key={width} data-testid="odd" style={{ width }}><Card title="Washed ashore" text="The light is out." /></div>)}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const box of canvas.getAllByTestId("odd")) {
      const card = box.querySelector("[data-surface]")!, under = getComputedStyle(card, "::after");
      await expect(under.backgroundColor).toBe(getComputedStyle(canvas.getByTestId("sheet")).backgroundColor);
      await expect(parseFloat(under.width)).toBeGreaterThan(card.getBoundingClientRect().width - 20);
    }
  },
};

/** The ring around what has focus is seen on what the button lies on. */
export const ButtonsOnPaper: Story = {
  render: () => <Surface kind="paper" style={{ display: "flex", gap: 12, padding: 32 }}><Button kind="main">Go on</Button><Button>Open the board</Button><Button kind="quiet">Not now</Button><Button isDisabled>Roll</Button></Surface>,
  play: async ({ canvas }) => {
    for (const b of canvas.getAllByRole("button")) await expect(ink(b)).toBe(value(b.closest("[data-style]")!, "--gme-paper-ink"));
  },
};

/** A component that is a surface has the surface's words too, whatever its own rules say. */
export const WordsOnACard: Story = {
  render: () => <div data-testid="table"><Card title="Washed ashore" text="The light is out." onPress={() => {}} /><Card title="Low tide" /></div>,
  play: async ({ canvas }) => {
    const probe = canvas.getByTestId("table").appendChild(document.createElement("i"));
    probe.style.color = "var(--gme-paper-ink)";
    for (const title of ["Washed ashore", "Low tide"]) await expect(getComputedStyle(canvas.getByText(title)).color).toBe(getComputedStyle(probe).color);
    probe.remove();
  },
};

/** One look shown inside another keeps to itself, as where looks are chosen. */
export const ALookInsideAnother: Story = {
  render: () => (
    <StyleRoot style={styleById("pixel")}>
      <div style={{ display: "grid", gap: 16, padding: 24 }}>
        <div data-testid="pixel"><Card title="On the table" /></div>
        <div data-testid="map"><StyleRoot style={styleById("map")}><Card title="An old map" /></StyleRoot></div>
      </div>
    </StyleRoot>
  ),
  play: async ({ canvas }) => {
    const picture = (id: string) => getComputedStyle(canvas.getByTestId(id).querySelector("[data-surface]")!, "::before").borderImageSource;
    await expect(picture("pixel")).toContain("card");
    await expect(picture("map")).toBe("none");
    const root = canvas.getByTestId("pixel").closest("[data-style]")!;
    await expect(getComputedStyle(root).backgroundImage).toContain("wood");
  },
};
