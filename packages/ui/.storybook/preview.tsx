import type { Preview } from "@storybook/react-vite";
import "@gme/styles/fonts.css";
import "@gme/styles/materials.css";
import { STYLES, styleById } from "@gme/styles";
import { StyleRoot } from "../src";

const preview: Preview = {
  // The tests run every story once in each style, and say which through this variable.
  initialGlobals: { style: import.meta.env["VITE_GME_STYLE"] ?? "paper", night: import.meta.env["VITE_GME_NIGHT"] ?? "off" },
  globalTypes: {
    night: { description: "Table by night", toolbar: { icon: "moon", items: [{ value: "off", title: "Day" }, { value: "on", title: "Night" }] } },
    style: {
      description: "Style",
      toolbar: { icon: "paintbrush", dynamicTitle: true, items: STYLES.map((s) => ({ value: s.id, title: s.name })) },
    },
  },
  parameters: { layout: "fullscreen", a11y: { test: "error" } },
  decorators: [
    (Story, { globals }) => (
      <StyleRoot style={styleById(String(globals["style"]))} night={globals["night"] === "on"}>
        <main style={{ padding: 24, minHeight: 200 }}>
          <Story />
        </main>
      </StyleRoot>
    ),
  ],
};
export default preview;
