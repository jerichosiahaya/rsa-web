import Link from "next/link";
import type { Page } from "@/lib/pagination";

/** Prev/next links that keep the other query parameters. */
export function Pagination({ page, params }: { page: Page<unknown>; params: Record<string, string | undefined> }) {
  if (page.pageCount <= 1) return <p className="muted">{page.total} data</p>;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `?${sp}`;
  };
  return (
    <nav className="pagination" aria-label="Halaman">
      {page.page > 1 ? <Link href={href(page.page - 1)} className="btn btn-sm">← Sebelumnya</Link> : <span />}
      <span className="muted">
        Halaman {page.page} dari {page.pageCount} · {page.total} data
      </span>
      {page.page < page.pageCount ? <Link href={href(page.page + 1)} className="btn btn-sm">Berikutnya →</Link> : <span />}
    </nav>
  );
}
