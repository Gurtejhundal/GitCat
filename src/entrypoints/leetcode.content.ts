import { defineContentScript } from 'wxt/utils/define-content-script';
import { browser } from 'wxt/browser';
import { submissionIdFromUrl } from '../adapters/leetcode';
export default defineContentScript({
  matches: ['https://leetcode.com/*'], registration: 'runtime', runAt: 'document_start',
  main(ctx) {
    const seen = new Set<string>();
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
    ctx.onInvalidated(() => observer.disconnect());
  },
});
