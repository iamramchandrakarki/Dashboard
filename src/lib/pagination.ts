export type PaginationItem = number | 'ellipsis-start' | 'ellipsis-end';

export function buildPaginationItems(
  currentPage: number,
  totalPages: number,
): PaginationItem[] {
  const safeTotal = Math.max(1, Math.trunc(totalPages));
  const page = Math.min(Math.max(1, Math.trunc(currentPage)), safeTotal);

  if (safeTotal <= 5) {
    return Array.from({ length: safeTotal }, (_, index) => index + 1);
  }

  if (page <= 3) {
    return [1, 2, 3, 'ellipsis-end', safeTotal];
  }

  if (page >= safeTotal - 2) {
    return [1, 'ellipsis-start', safeTotal - 2, safeTotal - 1, safeTotal];
  }

  return [1, 'ellipsis-start', page, 'ellipsis-end', safeTotal];
}
