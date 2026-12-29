/**
 * The vendors ranked closest to this one. Where the market uses segments, they come from the
 * same segment, established vendors first then startups; otherwise from the same list. Neighbours rather than the top four, so that every profile
 * is linked from others and nobody gets extra exposure. Order comes only from the market
 * lists; client or disclosure status is never an input.
 */
export function relatedVendors<T extends { name: string; segment?: string }>(
  lists: T[][],
  name: string,
  count = 4,
): T[] {
  const list = lists.find((l) => l.some((v) => v.name === name));
  if (!list) return [];
  const { segment } = list.find((v) => v.name === name)!;

  const nearest = (pool: T[]) => {
    const at = pool.findIndex((v) => v.name === name);
    const start = Math.max(0, Math.min(at - Math.floor(count / 2), pool.length - count - 1));
    return pool.slice(start, start + count + 1).filter((v) => v.name !== name);
  };

  const picked = nearest(segment ? lists.flat().filter((v) => v.segment === segment) : list);
  // A small segment may not have enough: fill up with the nearest others in the list.
  const extra = nearest(list).filter((v) => !picked.includes(v));
  return [...picked, ...extra].slice(0, count);
}
