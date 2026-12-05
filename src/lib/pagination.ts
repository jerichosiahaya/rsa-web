export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;

export type PageRequest = { page: number; pageSize: number };
export type Page<T> = { items: T[]; total: number; page: number; pageSize: number; pageCount: number };

export function pageRequest(page?: string | number, pageSize?: string | number): PageRequest {
  const p = Math.max(1, Math.floor(Number(page) || 1));
  const s = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(Number(pageSize) || DEFAULT_PAGE_SIZE)));
  return { page: p, pageSize: s };
}

export function offsetOf(req: PageRequest): number {
  return (req.page - 1) * req.pageSize;
}

export function toPage<T>(items: T[], total: number, req: PageRequest): Page<T> {
  return { items, total, ...req, pageCount: Math.max(1, Math.ceil(total / req.pageSize)) };
}
