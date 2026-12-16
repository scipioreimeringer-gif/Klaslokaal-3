// v118: exchange rates per 1 EUR (European Central Bank, via the free Frankfurter service — no key, no user data sent).
// Cached for 6 hours; only used when the teacher clicks an amount to see it in one currency.
export const revalidate = 21600;
const SOURCES = ['https://api.frankfurter.dev/v1/latest?base=EUR', 'https://api.frankfurter.app/latest?from=EUR'];
export async function GET() {
  for (const u of SOURCES) {
    try {
      const r = await fetch(u, {next: {revalidate: 21600}, signal: AbortSignal.timeout(5000)});
      if (!r.ok) continue;
      const j = await r.json() as {date?: string; rates?: Record<string, number>};
      if (j.rates && typeof j.rates.USD === 'number') return Response.json({date: j.date || '', rates: {...j.rates, EUR: 1}});
    } catch { /* next source */ }
  }
  return Response.json({error: 'unavailable'}, {status: 503});
}
