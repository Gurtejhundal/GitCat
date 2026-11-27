import { invariant, object } from './domain';
export interface Sender { id?: string; url?: string; frameId?: number; tab?: { id?: number; url?: string } }
export function messageSource(sender: Sender, extensionId: string): 'ui' | 'leetcode' {
  invariant(sender.id === extensionId && sender.url, 'Untrusted message sender');
  const url = new URL(sender.url);
  if (url.protocol === 'chrome-extension:' && url.hostname === extensionId && ['/popup.html', '/dashboard.html'].includes(url.pathname) && !sender.tab?.url?.startsWith('https:')) return 'ui';
  invariant(url.origin === 'https://leetcode.com' && sender.frameId === 0 && sender.tab?.id !== undefined && new URL(sender.tab.url ?? sender.url).origin === url.origin, 'Untrusted page context');
  return 'leetcode';
}
export function validateMessage(raw: unknown): Record<string, unknown> {
  const message = object(raw);
  invariant(typeof message.type === 'string' && message.type.length < 50, 'Invalid message type');
  invariant(JSON.stringify(message).length <= 600_000, 'Message too large');
  return message;
}
