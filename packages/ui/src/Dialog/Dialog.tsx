"use client";
import type { ReactNode } from "react";
import { Dialog as AriaDialog } from "react-aria-components/Dialog";
import { Heading } from "react-aria-components/Heading";
import { Modal, ModalOverlay } from "react-aria-components/Modal";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import s from "./Dialog.module.css";

/** Text too long to show at once must be reachable by keyboard, to scroll it. */
function reachable(body: HTMLDivElement | null) {
  if (body && body.scrollHeight > body.clientHeight) body.tabIndex = 0;
}

export type DialogProps = { title: string; isOpen: boolean; onClose: () => void; children?: ReactNode; /** Buttons, the safe one first. */ actions?: ReactNode };

export function Dialog({ title, isOpen, onClose, children, actions }: DialogProps) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable className={s.overlay!}>
      <Modal className={cx(frame, s.modal)}>
        <AriaDialog className={s.dialog!}>
          <Heading slot="title" level={2} className={s.title!}>{title}</Heading>
          <div className={s.body} ref={reachable}>{children}</div>
          {actions && <div className={s.actions}>{actions}</div>}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
