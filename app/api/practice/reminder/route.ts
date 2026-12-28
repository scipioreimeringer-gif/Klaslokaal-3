// v211: the calendar file of the daily reminder. No login and nothing personal in it: only a time, a language and the site.
import {okTime, reminderFile} from '../../../../lib/reminder';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, time = q.get('time'), day = q.get('day') || '';
  if (!okTime(time) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return Response.json({error: 'time'}, {status: 400});
  return new Response(reminderFile(time, (q.get('lang') || '').slice(0, 2), day), {headers: {'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="lingavio.ics"', 'Cache-Control': 'no-store'}});
}
