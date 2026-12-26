// v149: chat between a teacher and a student (pure helpers, unit-tested).
export type ChatThread = {id: string; name: string; sub: string; userId: string | null};
export type ChatOverview = {student_id: string; last_at: string; last_body: string; last_file: string | null; last_homework: boolean; last_mine: boolean; unread: number};
export type ChatMessage = {
  id: string; student_id: string; sender_id: string | null; from_teacher: boolean; body: string; file_path: string | null; file_name: string | null; file_size: number | null;
  assignment_id: string | null; created_at: string; read_at: string | null; assignments?: {title: string; due_at: string | null} | null;
};

/** Same list as the bucket "chat-files" (supabase/v149.sql). No HTML or SVG: those can carry scripts. */
export const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', txt: 'text/plain', mp3: 'audio/mpeg', m4a: 'audio/mp4',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export const MAX_FILE = 20 * 1024 * 1024, MAX_TEXT = 4000;
export const ACCEPT = Object.keys(FILE_TYPES).map(e => '.' + e).join(',');
export const extOf = (name: string) => (name.match(/\.([a-z0-9]{1,5})$/i)?.[1] || '').toLowerCase();
export const isImage = (name: string | null) => ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extOf(name || ''));
export function fileProblem(f: {name: string; size: number}): '' | 'type' | 'size' {
  return !FILE_TYPES[extOf(f.name)] ? 'type' : f.size > MAX_FILE || !f.size ? 'size' : '';
}
/** At most 200 characters, the extension stays. */
export const shortName = (n: string) => n.length <= 200 ? n : n.slice(0, 190) + '.' + extOf(n);
export const sizeText = (b: number | null) => !b ? '' : b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' kB' : (b / 1024 / 1024).toFixed(1) + ' MB';

/** Text cut into plain pieces and web links (only http/https, never another scheme). */
export function splitLinks(text: string): {text: string; href?: string}[] {
  const out: {text: string; href?: string}[] = []; let at = 0;
  for (const m of text.matchAll(/(?:https?:\/\/|www\.)[^\s<>"]+/gi)) {
    let u = m[0].replace(/[.,;:!?'\]]+$/, '');
    while (u.endsWith(')') && u.split(')').length > u.split('(').length) u = u.slice(0, -1);
    const href = /^www\./i.test(u) ? 'https://' + u : u;
    try { if (!new URL(href).hostname.includes('.')) continue; } catch { continue; }
    if (m.index > at) out.push({text: text.slice(at, m.index)});
    out.push({text: u, href}); at = m.index + u.length;
  }
  if (at < text.length) out.push({text: text.slice(at)});
  return out;
}

/** Conversations: newest message first, then the others by name. */
export function sortThreads<T extends ChatThread>(threads: T[], over: ChatOverview[]) {
  const at = new Map(over.map(o => [o.student_id, o.last_at]));
  return [...threads].sort((a, b) => (at.get(b.id) || '').localeCompare(at.get(a.id) || '') || a.name.localeCompare(b.name));
}
export const unreadOf = (over: ChatOverview[], threads: {id: string}[]) => { const ids = new Set(threads.map(t => t.id)); return over.reduce((n, o) => n + (ids.has(o.student_id) ? o.unread : 0), 0); };
