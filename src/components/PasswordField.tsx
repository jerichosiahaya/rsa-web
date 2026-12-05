"use client";

import { useState, type InputHTMLAttributes } from "react";
import { TextField } from "./TextField";

/** Password field with a "show password" checkbox (easier for older users and on phones). */
export function PasswordField(props: { label: string; name: string; supporting?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <TextField {...props} type={visible ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <label className="checkbox">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
        Tampilkan password
      </label>
    </div>
  );
}
