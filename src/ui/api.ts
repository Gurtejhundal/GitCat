import { browser } from 'wxt/browser';
export async function command<T>(type: string, fields: Record<string, unknown> = {}): Promise<T> {
  const response = await browser.runtime.sendMessage({ type, ...fields }) as { ok: boolean; data: T; error?: string };
  if (!response.ok) throw new Error(response.error ?? 'Request failed'); return response.data;
}
export function download(name: string, data: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
