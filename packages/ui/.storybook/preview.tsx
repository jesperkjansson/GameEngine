import type { Preview } from "@storybook/react-vite";
import "@gme/styles/fonts.css";
import { STYLES, styleById } from "@gme/styles";
import { StyleRoot } from "../src";

const preview: Preview = {
  // The tests run every story once in each style, and say which through this variable.
  initialGlobals: { style: import.meta.env["VITE_GME_STYLE"] ?? "paper" },
  globalTypes: {
    style: {
      description: "Style",
      toolbar: { icon: "paintbrush", dynamicTitle: true, items: STYLES.map((s) => ({ value: s.id, title: s.name })) },
    },
  },
  parameters: { layout: "fullscreen", a11y: { test: "error" } },
  decorators: [
    (Story, { globals }) => (
      <StyleRoot style={styleById(String(globals["style"]))}>
        <main style={{ padding: 24, minHeight: 200 }}>
          <Story />
        </main>
      </StyleRoot>
    ),
  ],
};
export default preview;
