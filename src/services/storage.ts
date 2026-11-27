import { invariant, type Item } from '../core/domain';
export interface CaptureJob { id: string; submissionId: string; accountKey: string; slug: string | null; observedAt: string; attempts: number; nextAttemptAt: number; diagnostic: string | null }
export class Store {
  private database: Promise<IDBDatabase>;
  constructor(name = 'gitcat') {
    this.database = new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore('items', { keyPath: 'id' });
        db.createObjectStore('captures', { keyPath: 'id' });
      };
      request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
      request.onerror = () => reject(new Error('Cannot open local inbox'));
    });
  }
  async all<T>(name: 'items' | 'captures'): Promise<T[]> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const request = db.transaction(name, 'readonly').objectStore(name).getAll();
      request.onsuccess = () => resolve(request.result as T[]); request.onerror = () => reject(request.error);
    });
  }
  async put<T>(name: 'items' | 'captures', value: T): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name, 'readwrite');
      transaction.objectStore(name).put(value);
      transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error);
    });
  }
  async remove(name: 'items' | 'captures', id: string): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(name, 'readwrite'); transaction.objectStore(name).delete(id);
      transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error);
    });
  }
  async update(id: string, change: (item: Item) => Item): Promise<Item> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('items', 'readwrite'), store = transaction.objectStore('items');
      const request = store.get(id); let result: Item;
      request.onsuccess = () => {
        try { invariant(request.result, 'Submission no longer exists'); result = change(request.result as Item); store.put(result); }
        catch (error) { transaction.abort(); reject(error); }
      };
      transaction.oncomplete = () => resolve(result); transaction.onerror = () => reject(transaction.error);
    });
  }
  async clear(): Promise<void> {
    const db = await this.database;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['items', 'captures'], 'readwrite');
      tx.objectStore('items').clear(); tx.objectStore('captures').clear(); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
    });
  }
}
