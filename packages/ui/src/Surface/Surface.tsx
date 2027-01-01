import type { ElementType, HTMLAttributes, ReactNode } from "react";

/** What something is made of. Each has the colours for words on it; a style with a material also has its picture. */
export type SurfaceKind = "paper" | "card" | "tile";
export type SurfaceProps = HTMLAttributes<HTMLElement> & { kind: SurfaceKind; as?: ElementType; selected?: boolean | undefined; children?: ReactNode };

/** Something that lies on the table. A component that is one itself has the attribute `data-surface`. How each looks is in `@gme/styles/materials.css`. */
export function Surface({ kind, as: Tag = "div", selected, ...rest }: SurfaceProps) {
  return <Tag {...rest} data-surface={kind} data-selected={selected || undefined} />;
}
