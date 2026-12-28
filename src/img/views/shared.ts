export function formatDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');

  return `${y}-${mo}-${d} ${h}:${mi}`;
}

export function paginate<T>(items: T[], command: string, limit = 12) {
  const pages = Math.max(1, Math.ceil(items.length / limit));
  const page = Math.min(pages, Math.max(1, Number(command.match(/\d+$/)?.[0]) || 1));

  return { page, pages, items: items.slice((page - 1) * limit, page * limit) };
}
