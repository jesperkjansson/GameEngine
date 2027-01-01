"use client";
import dynamic from "next/dynamic";

/** Only for campaigns with rules, and only when they're looked at. */
const sheet = () => import("./SheetPart").then((m) => m.SheetPart);
const picker = () => import("./RulesPicker").then((m) => m.RulesPicker);
export const fetchSheet = () => Promise.all([sheet(), picker()]);
export const SheetPart = dynamic(sheet, { ssr: false });
export const RulesPicker = dynamic(picker, { ssr: false });
