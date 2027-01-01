import type { Meta, StoryObj } from "@storybook/react-vite";
import { STYLES } from "@gme/styles";
import { expect } from "storybook/test";
import { Button } from "../Button/Button";
import { Card } from "../Card/Card";
import { Notice } from "../Notice/Notice";
import { StyleRoot } from "./StyleRoot";

const meta = { component: StyleRoot, args: { style: STYLES[0]!, children: null } } satisfies Meta<typeof StyleRoot>;
export default meta;

/** Every style the engine has, on the same small page. */
export const EveryStyle: StoryObj<typeof meta> = {
  render: () => (
    <div style={{ display: "grid", gap: 16 }}>
      {STYLES.map((style) => (
        <StyleRoot key={style.id} style={style}>
          <div style={{ display: "grid", gap: 16, padding: 24, justifyItems: "start" }}>
            <Card title={style.name} text="The same page, with only the style's values changed." footer="2 people, 1 secret" />
            <Button kind="main" onPress={() => {}}>{`Choose ${style.name}`}</Button>
            <Notice kind="info">Saved.</Notice>
          </div>
        </StyleRoot>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const fonts = STYLES.map((s) => getComputedStyle(canvas.getByRole("button", { name: `Choose ${s.name}` })).fontFamily);
    await expect(new Set(fonts).size).toBe(STYLES.length);
    await expect(fonts[0]).toContain(STYLES[0]!.type.text);
  },
};
