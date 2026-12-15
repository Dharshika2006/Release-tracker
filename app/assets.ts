import type { Release } from "./data";
const urls = new Map<string, string>();
export const resolve = (key: string) =>
  key.startsWith("asset:") ? urls.get(key) || "" : key;
export function stage(file: File) {
  const key = "asset:" + crypto.randomUUID();
  urls.set(key, URL.createObjectURL(file));
  return key;
}
export function releaseUrl(key: string) {
  const url = urls.get(key);
  if (url) URL.revokeObjectURL(url);
  urls.delete(key);
}
export function refs(items: Release[]) {
  return new Set(
    items
      .flatMap((r) => [r.art, ...(r.songs || []).map((t) => t.src)])
      .filter((s) => s.startsWith("asset:")),
  );
}
function transaction(run: (store: IDBObjectStore) => void) {
  return new Promise<void>((ok, fail) => {
    const request = indexedDB.open("slate-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onerror = () => fail(request.error);
    request.onblocked = () => fail(new Error("Storage blocked"));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("files", "readwrite");
      tx.oncomplete = () => {
        db.close();
        ok();
      };
      tx.onabort = () => {
        db.close();
        fail(tx.error);
      };
      try {
        run(tx.objectStore("files"));
      } catch (e) {
        tx.abort();
        fail(e);
      }
    };
  });
}
export async function restore(items: Release[]) {
  const ids = refs(items);
  if (!ids.size) return;
  await transaction((store) =>
    ids.forEach((id) => {
      const req = store.get(id);
      req.onsuccess = () => {
        if (req.result instanceof Blob && !urls.has(id))
          urls.set(id, URL.createObjectURL(req.result));
      };
    }),
  );
  if ([...ids].some((id) => !urls.has(id))) throw new Error("Missing files");
}
export function upload(files: Map<string, File>) {
  return transaction((store) =>
    files.forEach((file, key) => store.put(file, key)),
  );
}
export function discard(keys: string[], revoke = true) {
  if (!keys.length) return Promise.resolve();
  return transaction((store) => keys.forEach((id) => store.delete(id))).then(
    () => {
      if (revoke) keys.forEach(releaseUrl);
    },
  );
}
