import Link from "next/link";
import type { ReactNode } from "react";
import s from "./TextLink.module.css";

export const TextLink = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className={s.link}>{children}</Link>;
