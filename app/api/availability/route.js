import { DateTime } from 'luxon';
import { getService } from '@/lib/services';
import { slotsForDate, TZ } from '@/lib/availability';
import { json, handle } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  return handle(async () => {
    const u = new URL(req.url);
    const service = await getService(u.searchParams.get('service'));
    const date = u.searchParams.get('date') || '';
    if (!service) return json({ error: 'Unknown treatment.' }, 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !DateTime.fromISO(date, { zone: TZ }).isValid) return json({ error: 'Invalid date.' }, 400);
    return json({ date, slots: await slotsForDate(date, service.mins) });
  });
}
