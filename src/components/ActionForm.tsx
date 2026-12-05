"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/actions";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  /** Optional confirmation question shown before submitting. */
  confirm?: string;
  children: ReactNode;
};

/**
 * Form wrapper for server actions. Submits manually (instead of `action=`)
 * so the inputs keep their values when the server returns a validation error.
 */
export function ActionForm({ action, submitLabel, confirm, children }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {children}
      {state?.error && (
        <p className="alert alert-error" role="alert">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p className="alert alert-success" role="status">
          {state.success}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
