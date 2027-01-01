"use client";
import dynamic from "next/dynamic";

/** The editor is the heaviest part of the app, so it comes when it's needed. */
const load = () => import("./TextEditor").then((m) => m.TextEditor);
export const fetchTextEditor = () => void load().catch(() => {});
export const TextEditor = dynamic(load, { ssr: false, loading: () => <div style={{ minHeight: "12em" }} /> });
