"use client";
import type { ReactNode } from "react";
import { Tab, TabList, TabPanel, Tabs as AriaTabs } from "react-aria-components/Tabs";
import s from "./Tabs.module.css";

export type TabsProps = {
  /** What the tabs divide, for screen readers. */
  label: string;
  items: { id: string; label: string }[];
  selected: string;
  onSelect: (id: string) => void;
  /** The chosen tab's page. */
  children?: ReactNode;
};

export function Tabs({ label, items, selected, onSelect, children }: TabsProps) {
  return (
    <AriaTabs className={s.root!} selectedKey={selected} onSelectionChange={(key) => onSelect(String(key))}>
      <TabList aria-label={label} className={s.list!}>
        {items.map((item) => <Tab key={item.id} id={item.id} className={s.tab!}>{item.label}</Tab>)}
      </TabList>
      <TabPanel key={selected} id={selected} className={s.panel!}>{children}</TabPanel>
    </AriaTabs>
  );
}
