// Minimal page-evaluate surface; application code uses WXT's fully typed browser API.
declare const chrome: {
  permissions: { request(value: { origins: string[] }): Promise<boolean> };
  storage: { session: { set(value: Record<string, unknown>): Promise<void>; get(keys: string[]): Promise<Record<string, unknown>> }; local: { set(value: Record<string, unknown>): Promise<void> } };
  action: { openPopup(): Promise<void> };
  runtime: { sendMessage(message: unknown): Promise<{ ok: boolean; data: any; error?: string }>; getManifest(): { host_permissions?: string[]; action?: { default_popup?: string } } };
};
