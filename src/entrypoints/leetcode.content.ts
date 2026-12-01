import { defineContentScript } from 'wxt/utils/define-content-script';
import { browser } from 'wxt/browser';
import { submissionIdFromUrl } from '../adapters/leetcode';
export default defineContentScript({
  matches: ['https://leetcode.com/*'], registration: 'runtime', runAt: 'document_start',
  main(ctx) {
    const seen = new Set<string>();
    let card: HTMLIFrameElement | null = null, host: HTMLElement | null = null, previousFocus: HTMLElement | null = null;
    function closeCard(): void { host?.remove(); host = null; card = null; if (previousFocus?.isConnected) previousFocus.focus(); }
    const verified = (raw: unknown, sender: { id?: string }) => {
      const message = raw as { type?: string; url?: string };
      if (sender.id !== browser.runtime.id || message.type !== 'gitcat-verified' || typeof message.url !== 'string') return;
      const url = new URL(message.url);
      if (url.origin !== new URL(browser.runtime.getURL('/')).origin || url.pathname !== '/confirmation.html') return;
      host?.remove(); previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      host = document.createElement('div'); host.id = 'gitcat-confirmation';
      host.style.cssText = 'all:initial;position:fixed;right:12px;bottom:12px;z-index:2147483647;display:block;width:min(400px,calc(100vw - 24px));height:min(560px,calc(100dvh - 24px))';
      const shadow = host.attachShadow({ mode: 'closed' });
      card = document.createElement('iframe'); card.src = url.href; card.title = 'GitCat accepted submission review'; card.referrerPolicy = 'no-referrer';
      card.style.cssText = 'display:block;width:100%;height:100%;border:1px solid #262626;border-radius:8px;background:#0C0C0C;color-scheme:dark';
      shadow.append(card); (document.body ?? document.documentElement).append(host); document.getElementById('gitcat-notice')?.remove();
    };
    browser.runtime.onMessage.addListener(verified);
    function notify(id: string, url: string): void {
      if (seen.has(id)) return; seen.add(id);
      const slug = new URL(url).pathname.match(/^\/problems\/([a-z0-9-]+)\//)?.[1] ?? null;
      void browser.runtime.sendMessage({ type: 'capture', submissionId: id, slug, correlationId: crypto.randomUUID() }).then((result: { ok: boolean }) => {
        if (!result.ok) { seen.delete(id); return; }
        if (document.getElementById('gitcat-notice')) return;
        const toast = document.createElement('button'); toast.id = 'gitcat-notice';
        toast.textContent = 'GitCat · Submission observed — open review inbox';
        toast.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;padding:14px 18px;background:#161616;color:#F2F2F0;border:1px solid #C4F82A;border-radius:8px;font:14px system-ui;cursor:pointer';
        toast.onclick = () => { void browser.runtime.sendMessage({ type: 'open-review' }); toast.remove(); };
        (document.body ?? document.documentElement).append(toast);
      }).catch(() => seen.delete(id));
    }
    function scan(): void {
      const id = submissionIdFromUrl(location.href); if (id) notify(id, location.href);

    }
    ctx.addEventListener(window, 'message', event => {
      if (card && event.source === card.contentWindow && event.origin === new URL(browser.runtime.getURL('/')).origin && event.data?.source === 'gitcat-close-confirmation') { closeCard(); return; }
      if (event.source !== window || event.origin !== 'https://leetcode.com' || event.data?.source !== 'gitcat-submission-id-v1') return;
      if (typeof event.data.submissionId !== 'string' || !/^[1-9][0-9]{0,15}$/.test(event.data.submissionId) || typeof event.data.slug !== 'string' || !/^[a-z0-9-]+$/.test(event.data.slug)) return;
      notify(event.data.submissionId, `https://leetcode.com/problems/${event.data.slug}/`);
    });
    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return; scheduled = true;
      setTimeout(() => { scheduled = false; scan(); }, 250);
    });
    observer.observe(document, { childList: true, subtree: true }); scan();
    ctx.onInvalidated(() => { observer.disconnect(); browser.runtime.onMessage.removeListener(verified); host?.remove(); });
  },
});
