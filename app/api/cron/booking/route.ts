// v130: background part of the website bookings (Vercel Cron, same secret as the retention clean-up): unpaid reservations
// lapse, missed Google changes are caught up, unsent e-mails go out. Unpaid reservations also lapse on every visit to the
// booking page or the bookings screen, so a missed or rare run never keeps a time blocked for visitors.
import {calendarReady, bookingConfigured, pushCalendar, sendMessages, serviceDb} from '../../../../lib/server/booking';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !bookingConfigured()) return Response.json({skipped: 'not configured'}, {status: 503});
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({error: 'unauthorized'}, {status: 401});
  const db = serviceDb(), origin = new URL(req.url).origin, {data, error} = await db.rpc('booking_srv_tick');
  if (error) return Response.json({error: 'database'}, {status: 500});
  for (const id of (data || []) as string[]) { await calendarReady(db, id, true, origin, 0); await pushCalendar(db, id, origin); }
  return Response.json({ok: true, ...(await sendMessages(db, origin))});
}
