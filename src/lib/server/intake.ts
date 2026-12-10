import "server-only";
import { randomUUID } from "node:crypto";
import { CONSENT_VERSION } from "../schemas";
import type { Upload } from "./guard";
import type { Bucket, Store } from "./store";

export const consentStamp = () => ({ consent_at: new Date().toISOString(), consent_version: CONSENT_VERSION });

/** Uploads to a private bucket under unguessable names and records the pointers. All or nothing. */
export async function attach(store: Store, bucket: Bucket, owner: { cafe_id: string } | { supplier_id: string }, files: Upload[]) {
  const id = "cafe_id" in owner ? owner.cafe_id : owner.supplier_id;
  const done: string[] = [];
  try {
    for (const file of files) {
      const path = `${id}/${randomUUID()}.${file.ext}`;
      await store.putFile(bucket, path, file.bytes, file.mime);
      done.push(path);
      await store.insert("documents", [{ ...owner, bucket, path, filename: file.filename, mime: file.mime, size: file.bytes.length }]);
    }
  } catch (e) {
    await store.removeFiles(bucket, done).catch(() => {});
    throw e;
  }
}
