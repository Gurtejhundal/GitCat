export function memory(value: number | null): string {
  if (value === null) return 'unavailable';
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KiB`;
  return `${(value / 1024 ** 2).toFixed(1)} MiB`;
}
export function runtime(value: number | null): string { return value === null ? 'unavailable' : value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${value} ms`; }
