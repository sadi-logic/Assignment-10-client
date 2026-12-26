const priceFormatter = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });
const countFormatter = new Intl.NumberFormat("en-US");

/** Formats a price with the Bangladeshi Taka symbol, e.g. `৳68,000`. */
export function formatPrice(value: number): string {
  return `৳${priceFormatter.format(Number.isFinite(value) ? value : 0)}`;
}

export function formatCount(value: number): string {
  return countFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatListingDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Human "Listed …" label derived from the listing's creation timestamp. */
export function listedAgo(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Listed today";
  if (days === 1) return "Listed yesterday";
  if (days < 30) return `Listed ${days} days ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `Listed ${months} month${months === 1 ? "" : "s"} ago`;

  const years = Math.floor(days / 365);
  return `Listed ${years} year${years === 1 ? "" : "s"} ago`;
}

/** Short human reference for an order id, e.g. `#A1B2C3`. */
export function formatOrderRef(id: string): string {
  return id ? `#${id.slice(-6).toUpperCase()}` : "";
}

/** Full date + time label for order timelines, e.g. `26 Dec 2026, 14:46`. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${countFormatter.format(count)} ${count === 1 ? singular : plural}`;
}
