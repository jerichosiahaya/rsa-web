"use client";

import { useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";
import { ActionForm } from "./ActionForm";
import { Button, type ButtonVariant } from "./Button";
import type { IconName } from "./Icon";

/** A button that opens an M3 dialog containing a form (e.g. "Ganti password"). */
export function DialogForm({
  trigger,
  triggerIcon,
  triggerVariant = "outlined",
  title,
  action,
  submitLabel,
  children,
}: {
  trigger: string;
  triggerIcon?: IconName;
  triggerVariant?: ButtonVariant;
  title: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button variant={triggerVariant} size="small" icon={triggerIcon} onClick={() => ref.current?.showModal()}>
        {trigger}
      </Button>
      <dialog ref={ref} className="dialog" aria-label={title}>
        <h2>{title}</h2>
        <ActionForm action={action} submitLabel={submitLabel} onSuccess={() => ref.current?.close()} cancel={() => ref.current?.close()}>
          {children}
        </ActionForm>
      </dialog>
    </>
  );
}
