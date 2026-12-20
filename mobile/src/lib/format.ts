export const formatPoints = (amount?: number | null) => {
  const n = Number(amount || 0);
  if (n >= 10000000) return `${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(2)}L`;
  return new Intl.NumberFormat("en-IN").format(n);
};

export const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not scheduled";

/** Google Drive share links do not render as images; turn them into thumbnails. */
export const imageUrl = (url?: string | null, size = 600): string | undefined => {
  if (!url) return undefined;
  const id = url.match(/\/d\/([a-zA-Z0-9_-]+)/)?.[1] || url.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1];
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${size}` : url;
};

export const hostIdOf = (host: unknown) =>
  typeof host === "object" && host ? (host as { _id?: string })._id : (host as string | undefined);
