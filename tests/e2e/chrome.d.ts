// Minimal page-evaluate surface; application code uses WXT's fully typed browser API.
declare const chrome: {
  runtime: { sendMessage(message: unknown): Promise<{ ok: boolean; data: any; error?: string }>; getManifest(): { host_permissions?: string[]; action?: { default_popup?: string } } };
};
