"use client";
import dynamic from "next/dynamic";

const load = () => import("./Board").then((m) => m.Board);
export const fetchBoard = () => void load().catch(() => {});
export const Board = dynamic(load, { ssr: false });
