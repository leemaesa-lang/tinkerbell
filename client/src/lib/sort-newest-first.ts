/** Return a copy sorted newest-first; rows with missing/invalid dates stay at the end. */
export function sortNewestFirst<T>(
  rows: readonly T[],
  getDate: (row: T) => string | null | undefined,
): T[] {
  const timestamp = (value: string | null | undefined): number | null => {
    if (!value) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  };

  return [...rows].sort((left, right) => {
    const leftTime = timestamp(getDate(left));
    const rightTime = timestamp(getDate(right));
    if (leftTime === rightTime) return 0;
    if (leftTime === null) return 1;
    if (rightTime === null) return -1;
    return rightTime - leftTime;
  });
}
