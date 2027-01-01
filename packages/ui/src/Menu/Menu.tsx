"use client";
import type { ReactNode } from "react";
import { Menu as AriaMenu, MenuItem, MenuTrigger } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import { Button } from "../Button/Button";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import { IconButton } from "../IconButton/IconButton";
import s from "./Menu.module.css";

export type MenuProps = {
  label: string;
  /** A picture instead of the words, which are still read aloud. */
  icon?: ReactNode;
  items: { id: string; label: string; onAction: () => void; isDisabled?: boolean }[];
};

export function Menu({ label, icon, items }: MenuProps) {
  return (
    <MenuTrigger>
      {icon ? <IconButton label={label} icon={icon} /> : <Button>{label}</Button>}
      <Popover data-surface="card" className={cx(frame, s.popover)} placement="bottom end">
        <AriaMenu className={s.menu!} aria-label={label}>
          {items.map((item) => (
            <MenuItem key={item.id} id={item.id} className={s.item!} onAction={item.onAction} isDisabled={!!item.isDisabled}>{item.label}</MenuItem>
          ))}
        </AriaMenu>
      </Popover>
    </MenuTrigger>
  );
}
