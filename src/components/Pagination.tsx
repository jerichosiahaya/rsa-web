import type { Page } from "@/lib/pagination";
import { Button } from "./Button";

/** Table footer pagination with labeled buttons; keeps the other query parameters. */
export function Pagination({ page, params }: { page: Page<unknown>; params: Record<string, string | undefined> }) {
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `?${sp}`;
  };
  const first = page.total === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const last = Math.min(page.page * page.pageSize, page.total);
  const hasPrev = page.page > 1;
  const hasNext = page.page < page.pageCount;
  return (
    <nav className="pagination" aria-label="Halaman">
      <span className="count">
        Menampilkan {first.toLocaleString("id-ID")}–{last.toLocaleString("id-ID")} dari {page.total.toLocaleString("id-ID")}
      </span>
      {(hasPrev || hasNext) && (
        <>
          {hasPrev ? (
            <Button variant="outlined" size="small" icon="chevron_left" href={href(page.page - 1)}>
              Sebelumnya
            </Button>
          ) : (
            <Button variant="outlined" size="small" icon="chevron_left" disabled>
              Sebelumnya
            </Button>
          )}
          {hasNext ? (
            <Button variant="outlined" size="small" href={href(page.page + 1)}>
              Berikutnya ›
            </Button>
          ) : (
            <Button variant="outlined" size="small" disabled>
              Berikutnya ›
            </Button>
          )}
        </>
      )}
    </nav>
  );
}
