import { invariant, type Item } from '../core/domain';
import type { OperationJob } from '../core/operations';
export type StoreName = 'items' | 'history' | 'captures' | 'operations' | 'operation-heads';
const operationEntry = (job: OperationJob): OperationJob => ({ ...job, plan: { ...job.plan, writes: [] } });
export const historyEntry = (item: Item): Item => ({ ...item, submission: { ...item.submission, code: '' }, preview: null, previewDigest: null, approval: null });
export interface CaptureJob { id: string; submissionId: string; accountKey: string; slug: string | null; observedAt: string; attempts: number; nextAttemptAt: number; diagnostic: string | null; expiresAt?: number; tabId?: number }
export class Store {
  private database: Promise<IDBDatabase>;
  constructor(name = 'gitcat', private changed: () => void = () => {}) {
    this.database = new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 4);
      request.onupgradeneeded = () => {
        const db = request.result;
        const tx = request.transaction!;
        for (const name of ['items', 'history', 'captures', 'operations', 'operation-heads']) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
        for (const [name, key] of [['history', 'submission.acceptedAt'], ['captures', 'observedAt'], ['operations', 'plan.preparedAt'], ['operation-heads', 'plan.preparedAt']]) { const store = tx.objectStore(name!); if (!store.indexNames.contains('date')) store.createIndex('date', key!); }
        const cursor = tx.objectStore('items').openCursor();
        const jobs = tx.objectStore('operations').openCursor();
        jobs.onsuccess = () => { const row = jobs.result; if (row) { tx.objectStore('operation-heads').put(operationEntry(row.value as OperationJob)); row.continue(); } };
        cursor.onsuccess = () => { const row = cursor.result; if (row) { tx.objectStore('history').put(historyEntry(row.value as Item)); row.continue(); } };
      };
      request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
      request.onerror = () => reject(new Error('Cannot open local inbox'));
    });
  }
  async all<T>(name: StoreName): Promise<T[]> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const request = db.transaction(name, 'readonly').objectStore(name).getAll();
      request.onsuccess = () => resolve(request.result as T[]); request.onerror = () => reject(request.error);
    });
  }
  async get<T>(name: StoreName, id: string): Promise<T | undefined> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const request = db.transaction(name, 'readonly').objectStore(name).get(id);
      request.onsuccess = () => resolve(request.result as T | undefined); request.onerror = () => reject(request.error);
    });
  }
  async page<T>(name: StoreName, offset: number, limit: number, accept: (value: T) => boolean = () => true): Promise<{ rows: T[]; total: number }> {
    invariant(Number.isSafeInteger(offset) && offset >= 0 && Number.isSafeInteger(limit) && limit >= 1 && limit <= 50, 'Invalid page');
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const rows: T[] = []; let total = 0;
      const tx = db.transaction(name, 'readonly'), store = tx.objectStore(name), request = (store.indexNames.contains('date') ? store.index('date') : store).openCursor(null, 'prev');
      request.onsuccess = () => { const cursor = request.result; if (!cursor) return; const value = cursor.value as T; if (accept(value)) { if (total >= offset && rows.length < limit) rows.push(value); total++; } cursor.continue(); };
      tx.oncomplete = () => resolve({ rows, total }); tx.onerror = () => reject(tx.error);
    });
  }
  async put<T>(name: StoreName, value: T): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name === 'items' ? ['items', 'history'] : name === 'operations' ? ['operations', 'operation-heads'] : name, 'readwrite');
      transaction.objectStore(name).put(value);
      if (name === 'items') transaction.objectStore('history').put(historyEntry(value as Item));
      if (name === 'operations') transaction.objectStore('operation-heads').put(operationEntry(value as OperationJob));
      transaction.oncomplete = () => { this.changed(); resolve(); }; transaction.onerror = () => reject(transaction.error);
    });
  }
  async remove(name: StoreName, id: string): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name === 'operations' ? ['operations', 'operation-heads'] : name, 'readwrite'); transaction.objectStore(name).delete(id); if (name === 'operations') transaction.objectStore('operation-heads').delete(id);
      transaction.oncomplete = () => { this.changed(); resolve(); }; transaction.onerror = () => reject(transaction.error);
    });
  }
  async update(id: string, change: (item: Item) => Item): Promise<Item> {
    return this.mutate('items', id, change);
  }
  async updateOperation(id: string, change: (job: OperationJob) => OperationJob): Promise<OperationJob> {
    return this.mutate('operations', id, change);
  }
  private async mutate<T>(name: 'items' | 'operations', id: string, change: (value: T) => T): Promise<T> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name === 'items' ? ['items', 'history'] : name === 'operations' ? ['operations', 'operation-heads'] : name, 'readwrite'), store = transaction.objectStore(name);
      const request = store.get(id); let result: T;
      request.onsuccess = () => {
        try { invariant(request.result, 'Local record no longer exists'); result = change(request.result as T); store.put(result); if (name === 'items') transaction.objectStore('history').put(historyEntry(result as Item)); if (name === 'operations') transaction.objectStore('operation-heads').put(operationEntry(result as OperationJob)); }
        catch (error) { transaction.abort(); reject(error); }
      };
      transaction.oncomplete = () => { this.changed(); resolve(result); }; transaction.onerror = () => reject(transaction.error);
    });
  }
  async clear(): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['items', 'history', 'captures', 'operations', 'operation-heads'], 'readwrite');
      for (const name of ['items', 'history', 'captures', 'operations', 'operation-heads']) tx.objectStore(name).clear(); tx.oncomplete = () => { this.changed(); resolve(); }; tx.onerror = () => reject(tx.error);
    });
  }
}
