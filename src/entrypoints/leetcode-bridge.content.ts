import { defineContentScript } from 'wxt/utils/define-content-script';
export default defineContentScript({
  matches: ['https://leetcode.com/*'], registration: 'runtime', world: 'MAIN', runAt: 'document_start',
  main() {
    function observe(url: string, payload: unknown): void {
      try {
        const parsed = new URL(url, location.href);
        const slug = parsed.pathname.match(/^\/problems\/([a-z0-9-]+)\/submit\/?$/)?.[1];
        if (parsed.origin !== 'https://leetcode.com' || !slug || !payload || typeof payload !== 'object') return;
        const id = (payload as Record<string, unknown>).submission_id;
        if (!['string', 'number'].includes(typeof id) || !/^[1-9][0-9]{0,15}$/.test(String(id))) return;
        window.postMessage({ source: 'gitcat-submission-id-v1', submissionId: String(id), slug }, location.origin);
      } catch { /* Observation must never alter judge behavior. */ }
    }
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      const response = await originalFetch.apply(this, args);
      const url = typeof args[0] === 'string' ? args[0] : args[0] instanceof URL ? args[0].href : args[0].url;
      if (/\/submit\/?(?:\?|$)/.test(url)) void response.clone().json().then(data => observe(url, data)).catch(() => {});
      return response;
    };
    const originalOpen = XMLHttpRequest.prototype.open;
    const urls = new WeakMap<XMLHttpRequest, string>();
    XMLHttpRequest.prototype.open = function (method: string, url: string | URL, async: boolean = true, username?: string | null, password?: string | null) {
      urls.set(this, String(url));
      return originalOpen.call(this, method, url, async, username, password);
    };
    const originalSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      const url = urls.get(this) ?? '';
      if (/\/submit\/?(?:\?|$)/.test(url)) this.addEventListener('load', () => {
        try { observe(url, this.responseType === 'json' ? this.response : JSON.parse(this.responseText)); } catch { /* Non-JSON judge response. */ }
      }, { once: true });
      return originalSend.call(this, body);
    };
  },
});
