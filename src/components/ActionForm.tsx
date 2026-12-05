"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/action-state";
import { Button, IconButton, type ButtonVariant } from "./Button";
import { Banner } from "./Display";
import { Icon, type IconName } from "./Icon";

type Confirm = { title: string; body?: string; confirmLabel?: string; icon?: IconName };

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  submitIcon?: IconName;
  variant?: ButtonVariant;
  /** Ask for confirmation in an M3 dialog before submitting. */
  confirm?: Confirm;
  className?: string;
  /** Called after a successful submit (e.g. to close a dialog). */
  onSuccess?: () => void;
  /** Shows a "Batal" text button next to submit. */
  cancel?: () => void;
  children?: ReactNode;
};

/**
 * Form wrapper for server actions. Submits manually (not via `action=`) so
 * inputs keep their values on validation errors. Errors show as a banner,
 * success as a snackbar, and a linear progress indicator shows while pending.
 */
export function ActionForm({ action, submitLabel, submitIcon, variant = "filled", confirm, className = "form", onSuccess, cancel, children }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  useEffect(() => {
    if (state?.error) {
      // Make sure the message is seen (and announced) even on long forms.
      errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      errorRef.current?.focus({ preventScroll: true });
    }
    if (!state?.success) return;
    // Only one snackbar at a time: tell other forms to hide theirs.
    window.dispatchEvent(new Event("rsa:snackbar"));
    setSnackbar(state.success);
    onSuccess?.();
    const t = setTimeout(() => setSnackbar(null), 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    if (!snackbar) return;
    const hide = () => setSnackbar(null);
    // Registered after this snackbar's own event was dispatched, so it only hears newer ones.
    const t = setTimeout(() => window.addEventListener("rsa:snackbar", hide), 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("rsa:snackbar", hide);
    };
  }, [snackbar]);

  function submitNow() {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    startTransition(() => formAction(data));
  }

  return (
    <>
      <form
        ref={formRef}
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          if (confirm) dialogRef.current?.showModal();
          else submitNow();
        }}
      >
        {children}
        {state?.error && (
          <div ref={errorRef} tabIndex={-1} className="focus-target">
            <Banner tone="error">{state.error}</Banner>
          </div>
        )}
        {pending && <div className="progress-linear" role="progressbar" aria-label="Menyimpan" />}
        <div className="form-actions">
          {cancel && (
            <Button variant="text" onClick={cancel}>
              Batal
            </Button>
          )}
          <Button type="submit" variant={variant} icon={submitIcon} disabled={pending}>
            {submitLabel}
          </Button>
        </div>
      </form>

      {confirm && (
        <dialog ref={dialogRef} className={`dialog ${confirm.icon ? "has-icon" : ""}`} aria-labelledby="confirm-title">
          {confirm.icon && (
            <div className="dialog-icon">
              <Icon name={confirm.icon} />
            </div>
          )}
          <h2 id="confirm-title">{confirm.title}</h2>
          {confirm.body && <p>{confirm.body}</p>}
          <div className="form-actions">
            <Button variant="text" onClick={() => dialogRef.current?.close()}>
              Batal
            </Button>
            <Button
              variant={variant === "danger" ? "danger" : "filled"}
              onClick={() => {
                dialogRef.current?.close();
                submitNow();
              }}
            >
              {confirm.confirmLabel ?? "Ya"}
            </Button>
          </div>
        </dialog>
      )}

      {snackbar && (
        <div className="snackbar" role="status">
          <span>{snackbar}</span>
          <IconButton icon="close" label="Tutup" onClick={() => setSnackbar(null)} />
        </div>
      )}
    </>
  );
}
