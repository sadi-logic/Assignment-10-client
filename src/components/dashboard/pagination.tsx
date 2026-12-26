import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/format";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  shown: number;
  onPage: (page: number) => void;
  noun?: string;
}

/** Shared dashboard pagination bar (listings, sellers, orders). */
export function Pagination({
  page,
  totalPages,
  total,
  limit,
  shown,
  onPage,
  noun = "listings",
}: PaginationProps) {
  if (totalPages <= 1) {
    return (
      <p className="px-1 text-xs text-brand-muted">
        Showing {shown} of {formatCount(total)} {noun}
      </p>
    );
  }

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, start + shown - 1);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 rounded-[1.3rem] border border-brand-border bg-brand-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-brand-muted">
        Showing <span className="font-semibold text-brand-plum">{formatCount(start)}</span>
        {"\u2013"}
        <span className="font-semibold text-brand-plum">{formatCount(end)}</span> of{" "}
        <span className="font-semibold text-brand-plum">{formatCount(total)}</span> {noun}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Previous
        </Button>
        <span className="px-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
          Page {page} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="h-9 rounded-full border-brand-border bg-brand-surface px-3.5 text-xs font-semibold text-brand-plum hover:bg-brand-cream hover:text-brand-plum"
        >
          Next
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
