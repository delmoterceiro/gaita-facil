// Gravações guardadas só neste aparelho (IndexedDB).
import type { Inst } from './name';

export interface Recording {
  id: number;
  inst: Inst;
  name: string;
  /** Data em milissegundos. */
  at: number;
  seconds: number;
  audio: Blob;
}

const TABLE = 'gravacoes';

const ask = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((ok, fail) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });

let opened: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
  if (!opened) {
    const r = indexedDB.open('estudo-musical', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLE, { keyPath: 'id' });
    opened = ask(r);
    opened.catch(() => (opened = undefined)); // tenta de novo na próxima
  }
  return opened;
}

async function change(fn: (s: IDBObjectStore) => void): Promise<void> {
  const t = (await db()).transaction(TABLE, 'readwrite');
  // só conta como salvo quando a transação termina
  const end = new Promise<void>((ok, fail) => {
    t.oncomplete = () => ok();
    t.onabort = t.onerror = () => fail(t.error);
  });
  fn(t.objectStore(TABLE));
  return end;
}

/** Da mais nova para a mais antiga. */
export async function listRecordings(inst: Inst): Promise<Recording[]> {
  const all = await ask<Recording[]>((await db()).transaction(TABLE).objectStore(TABLE).getAll());
  return all.filter((r) => r.inst === inst).sort((a, b) => b.at - a.at);
}
export const putRecording = (r: Recording): Promise<void> => change((s) => void s.put(r));
export const deleteRecording = (id: number): Promise<void> => change((s) => void s.delete(id));
