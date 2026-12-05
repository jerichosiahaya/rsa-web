import type { Page } from "@/lib/pagination";
import { IconButton } from "./Button";

/** Table footer pagination; keeps the other query parameters. */
export function Pagination({ page, params }: { page: Page<unknown>; params: Record<string, string | undefined> }) {
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `?${sp}`;
  };
  const first = page.total === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const last = Math.min(page.page * page.pageSize, page.total);
  return (
    <nav className="pagination" aria-label="Halaman">
      <span>
        {first}–{last} dari {page.total.toLocaleString("id-ID")}
      </span>
      <IconButton icon="chevron_left" label="Halaman sebelumnya" href={href(page.page - 1)} disabled={page.page <= 1} />
      <IconButton icon="chevron_right" label="Halaman berikutnya" href={href(page.page + 1)} disabled={page.page >= page.pageCount} />
    </nav>
  );
}
