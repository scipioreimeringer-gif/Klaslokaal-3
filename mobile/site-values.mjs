// Prints the two public Supabase values that www.lingavio.com itself sends to every visitor, so that the app always uses
// the same database as the website. In GitHub Actions: node site-values.mjs >> "$GITHUB_ENV"
const site = 'https://www.lingavio.com', get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ': ' + r.status); return r.text(); };
const files = [...new Set((await get(site + '/login')).match(/\/_next\/static\/chunks\/[^"\\]+?\.js/g) || [])];
let url, key;
for (const f of files) { const s = await get(site + f); url ??= s.match(/https:\/\/[a-z]{20}\.supabase\.co/)?.[0]; key ??= s.match(/sb_publishable_[\w-]+/)?.[0]; if (url && key) break; }
if (!url || !key) { console.error('Supabase-waarden niet gevonden op ' + site); process.exit(1); }
console.log('NEXT_PUBLIC_SUPABASE_URL=' + url + '\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=' + key);
