import { getService } from '@/lib/services';
import { daysWithSlots } from '@/lib/availability';
import { json, handle } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  return handle(async () => {
    const service = await getService(new URL(req.url).searchParams.get('service'));
    if (!service) return json({ error: 'Unknown treatment.' }, 400);
    return json({ days: await daysWithSlots(service.mins) });
  });
}
