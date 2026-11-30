import { invariant, type Item } from '../core/domain';
import type { OperationJob } from '../core/operations';
export interface CaptureJob { id: string; submissionId: string; accountKey: string; slug: string | null; observedAt: string; attempts: number; nextAttemptAt: number; diagnostic: string | null }
export class Store {
  private database: Promise<IDBDatabase>;
  constructor(name = 'gitcat') {
    this.database = new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const name of ['items', 'captures', 'operations']) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
      };
      request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
      request.onerror = () => reject(new Error('Cannot open local inbox'));
    });
  }
  async all<T>(name: 'items' | 'captures' | 'operations'): Promise<T[]> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const request = db.transaction(name, 'readonly').objectStore(name).getAll();
      request.onsuccess = () => resolve(request.result as T[]); request.onerror = () => reject(request.error);
    });
  }
  async put<T>(name: 'items' | 'captures' | 'operations', value: T): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name, 'readwrite');
      transaction.objectStore(name).put(value);
      transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error);
    });
  }
  async remove(name: 'items' | 'captures' | 'operations', id: string): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name, 'readwrite'); transaction.objectStore(name).delete(id);
      transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error);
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
      const transaction = db.transaction(name, 'readwrite'), store = transaction.objectStore(name);
      const request = store.get(id); let result: T;
      request.onsuccess = () => {
        try { invariant(request.result, 'Local record no longer exists'); result = change(request.result as T); store.put(result); }
        catch (error) { transaction.abort(); reject(error); }
      };
      transaction.oncomplete = () => resolve(result); transaction.onerror = () => reject(transaction.error);
    });
  }
  async clear(): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['items', 'captures', 'operations'], 'readwrite');
      for (const name of ['items', 'captures', 'operations']) tx.objectStore(name).clear(); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
    });
  }
}
