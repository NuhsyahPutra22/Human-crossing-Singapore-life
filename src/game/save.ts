/** The database keeps the game's first name, 'human-crossing', so lives saved before the rename still load.
 * Three save slots in IndexedDB, with an in-memory fallback when the browser blocks storage. */
import type { Life } from './types'
const memory = new Map<number, Life>()
export let persistent = true
function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => { try { const q = indexedDB.open('human-crossing', 1); q.onupgradeneeded = () => q.result.createObjectStore('lives'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) } catch (e) { no(e) } })
}
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((ok, no) => { const t = db.transaction('lives', mode), q = f(t.objectStore('lives')); t.oncomplete = () => { db.close(); ok(q.result) }; t.onerror = t.onabort = () => { db.close(); no(t.error) } })
}
export async function saveLife(slot: number, l: Life) { memory.set(slot, l); try { await run('readwrite', s => s.put(l, slot)); persistent = true } catch { persistent = false } }
export async function loadLife(slot: number): Promise<Life | null> { try { return (await run('readonly', s => s.get(slot))) ?? memory.get(slot) ?? null } catch { persistent = false; return memory.get(slot) ?? null } }
export async function deleteLife(slot: number) { memory.delete(slot); try { await run('readwrite', s => s.delete(slot)) } catch { persistent = false } }
