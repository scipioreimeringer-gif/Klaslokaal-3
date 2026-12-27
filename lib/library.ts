// v174: the lesson library — file names, zip files and uploads. Pure helpers are unit-tested; the database decides who may see what.
import type {SupabaseClient} from '@supabase/supabase-js';

export type LibraryItem = {id: string; owner_teacher: string; subject: string; level: string; lesson_no: number; title: string; pdf_path: string | null; pptx_path: string | null; shared: boolean};
export const LIB_COLS = 'id,owner_teacher,subject,level,lesson_no,title,pdf_path,pptx_path,shared';
export const LIB_MAX = 20 * 1024 * 1024, ZIP_MAX = 200 * 1024 * 1024;
const MIME = {pdf: 'application/pdf', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'} as const;
type Ext = keyof typeof MIME;
export type LessonFile = {subject: string; level: string; no: number; title: string; ext: Ext; blob: () => Promise<Blob>};
export type LessonUpload = {subject: string; level: string; no: number; title: string; files: Partial<Record<Ext, () => Promise<Blob>>>};

/** "A1-10 Lidwoorden deel 1.pdf" = Dutch; "PT A1-10 Artigos.pdf" = Portuguese. Folders in front are ignored. */
export function parseLessonName(path: string): Omit<LessonFile, 'blob'> | null {
  const name = path.split(/[\\/]/).pop() || '';
  const m = name.match(/^(?:(NL|PT|EN|ES|FR|DE)[ _-]+)?(A0|A1|A2|B1|B2|C1|C2)[ _-]?(\d{1,3})[ ._-]+(.+)\.(pdf|pptx)$/i);
  if (!m || !+m[3]) return null;
  const title = m[4].replace(/_/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  return title ? {subject: (m[1] || 'nl').toLowerCase(), level: m[2].toUpperCase(), no: +m[3], title, ext: m[5].toLowerCase() as Ext} : null;
}

/** Files in a zip (stored or deflate). Read piece by piece, without a package. */
export async function readZip(zip: Blob): Promise<{name: string; size: number; blob: () => Promise<Blob>}[]> {
  const tail = new DataView(await zip.slice(Math.max(0, zip.size - 65557)).arrayBuffer());
  let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  const count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
  const dir = new DataView(await zip.slice(at, at + size).arrayBuffer()), out = [];
  for (let i = 0, p = 0; i < count; i++) {
    if (dir.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
    const method = dir.getUint16(p + 10, true), packed = dir.getUint32(p + 20, true), full = dir.getUint32(p + 24, true), n = dir.getUint16(p + 28, true), offset = dir.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, n));
    p += 46 + n + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
    if (name.endsWith('/') || name.startsWith('__MACOSX') || full > LIB_MAX || (method !== 0 && method !== 8)) continue;
    out.push({name, size: full, blob: async () => {
      const h = new DataView(await zip.slice(offset, offset + 30).arrayBuffer()), from = offset + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      const raw = zip.slice(from, from + packed);
      const b = method ? await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : raw;
      if (b.size !== full) throw new Error('zip');
      return b;
    }});
  }
  return out;
}

/** Chosen files (also zips) → one entry per lesson, the PDF only (a PowerPoint in the zip is left out). `skipped`: names that are not a lesson. */
export async function planUpload(files: File[]): Promise<{lessons: LessonUpload[]; skipped: string[]}> {
  const map = new Map<string, LessonUpload>(), skipped: string[] = [];
  const add = (name: string, size: number, blob: () => Promise<Blob>) => {
    const f = parseLessonName(name); if (!f || !size || size > LIB_MAX) { skipped.push(name.split('/').pop() || name); return; }
    const k = [f.subject, f.level, f.no].join('|'), l = map.get(k) || {subject: f.subject, level: f.level, no: f.no, title: f.title, files: {}};
    l.files[f.ext] = blob; map.set(k, l);
  };
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      if (f.size > ZIP_MAX) { skipped.push(f.name); continue; }
      try { for (const x of await readZip(f)) add(x.name, x.size, x.blob); } catch { skipped.push(f.name); }
    } else add(f.name, f.size, async () => f);
  }
  for (const [k, l] of map) { delete l.files.pptx; if (!l.files.pdf) { map.delete(k); skipped.push(itemLabel({level: l.level, lesson_no: l.no, title: l.title}) + '.pptx'); } }   // v175: only the pdf, shown on the site
  return {lessons: [...map.values()].sort((a, b) => order(a) < order(b) ? -1 : 1), skipped};
}
const order = (l: LessonUpload) => l.subject + l.level + String(l.no).padStart(3, '0');

/** One lesson: files first, then the row, then the replaced files go. The same lesson number again = a new version of that lesson. */
export async function saveLesson(db: SupabaseClient, uid: string, l: LessonUpload, old: LibraryItem | undefined, shared: boolean) {
  const st = db.storage.from('library'), paths: {pdf_path?: string; pptx_path?: string} = {}, done: string[] = [];
  try {
    for (const ext of ['pdf', 'pptx'] as const) {
      const get = l.files[ext]; if (!get) continue;
      const path = `${uid}/${crypto.randomUUID()}.${ext}`, r = await st.upload(path, new Blob([await get()], {type: MIME[ext]}), {contentType: MIME[ext], upsert: false});
      if (r.error) throw r.error;
      done.push(path); paths[`${ext}_path`] = path;
    }
    const row = {title: l.title, ...paths, ...(old?.pptx_path && !paths.pptx_path ? {pptx_path: null} : {}), ...(shared ? {shared: true} : {})};
    const r = old ? await db.from('library_items').update(row).eq('id', old.id) : await db.from('library_items').insert({subject: l.subject, level: l.level, lesson_no: l.no, ...row});
    if (r.error) throw r.error;
  } catch (e) { if (done.length) await st.remove(done).catch(() => null); throw e; }
  const gone = old ? [paths.pdf_path && old.pdf_path, old.pptx_path].filter((x): x is string => !!x) : [];
  if (gone.length) await st.remove(gone).catch(() => null);              // otherwise the daily clean-up does it (account_files)
}
export async function loadLibrary(db: SupabaseClient) {
  const r = await db.from('library_items').select(LIB_COLS).order('subject').order('level').order('lesson_no').limit(2000);
  return {rows: (r.data || []) as LibraryItem[], missing: !!r.error && (r.error.code === 'PGRST205' || r.error.code === '42P01'), error: r.error?.message || ''};
}
export const itemLabel = (i: {level: string; lesson_no: number; title: string}) => `${i.level}-${String(i.lesson_no).padStart(2, '0')} ${i.title}`;
