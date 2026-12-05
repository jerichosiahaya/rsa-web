"use client";

import { Button } from "./Button";

export function PrintButton() {
  return (
    <Button variant="outlined" icon="print" onClick={() => window.print()}>
      Cetak
    </Button>
  );
}
