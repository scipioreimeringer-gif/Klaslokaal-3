// v130: teacher side of the website bookings. GET = is everything set up?; POST = the teacher changed something
// (paid, declined, settings): send the e-mails and update Google now. Decisions themselves go through the checked
// database functions with the teacher's own session.
import {authUser, HttpError, jsonError} from '../../../lib/server/ai';
import {bookingConfigured, calendarReady, mailConfigured, pushCalendar, sendMessages, serviceDb} from '../../../lib/server/booking';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

async function teacher(req: Request) {
  const {db, user} = await authUser(req);
  if (!(await db.rpc('is_teacher')).data) throw new HttpError(403, 'Alleen voor docenten.');
  return user.id;
}
export async function GET(req: Request) {
  try {
    const id = await teacher(req);
    if (!bookingConfigured()) return Response.json({server: false, mail: mailConfigured(), calendar: false});
    return Response.json({server: true, mail: mailConfigured(), calendar: await calendarReady(serviceDb(), id, true, new URL(req.url).origin, 60e3)});
  } catch (e) { return jsonError(e); }
}
export async function POST(req: Request) {
  try {
    const id = await teacher(req);
    if (!bookingConfigured()) return Response.json({server: false});
    const db = serviceDb(), origin = new URL(req.url).origin;
    await pushCalendar(db, id, origin);
    return Response.json({server: true, mail: mailConfigured(), ...(await sendMessages(db, origin))});
  } catch (e) { return jsonError(e); }
}
