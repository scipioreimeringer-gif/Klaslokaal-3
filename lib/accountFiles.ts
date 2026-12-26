// v166: removes the stored files of deleted accounts. The database queues them (v166.sql); a file that could not be
// removed stays in the queue and is tried again by the daily clean-up.
import type {SupabaseClient} from '@supabase/supabase-js';

async function folder(db: SupabaseClient, bucket: string, path: string, depth = 0): Promise<string[]> {
  const files: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const {data, error} = await db.storage.from(bucket).list(path, {limit: 100, offset});
    if (error) throw error;
    for (const x of data || []) {
      if (x.id) files.push(`${path}/${x.name}`);
      else if (depth < 4) files.push(...await folder(db, bucket, `${path}/${x.name}`, depth + 1));
    }
    if (!data || data.length < 100) return files;
  }
}

/** Returns how many entries are still waiting. */
export async function removeAccountFiles(db: SupabaseClient, limit = 500): Promise<number> {
  const {data, error} = await db.from('account_files').select('id,bucket,path').order('id').limit(limit);
  if (error) throw error;
  let left = 0;
  const one = async (e: {id: number; bucket: string; path: string}) => {
    try {
      if (!/^[0-9a-f-]{36}\/./.test(e.path + (e.path.endsWith('/') ? '.' : ''))) throw new Error('path');     // never a whole bucket
      const files = e.path.endsWith('/') ? await folder(db, e.bucket, e.path.slice(0, -1)) : [e.path];
      for (let i = 0; i < files.length; i += 100) { const r = await db.storage.from(e.bucket).remove(files.slice(i, i + 100)); if (r.error) throw r.error; }
      const r = await db.from('account_files').delete().eq('id', e.id); if (r.error) throw r.error;
    } catch { left++; }
  };
  const all = data || [];
  for (let i = 0; i < all.length; i += 8) await Promise.all(all.slice(i, i + 8).map(one));
  return left;
}
