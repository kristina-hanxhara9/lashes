import { isAdmin } from '@/lib/auth';
import { listServices, validateService, saveService } from '@/lib/services';
import { json, handle, body } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    return json({ services: await listServices({ all: true }) });
  });
}

// Create (no id) or update (with id) a service. Services are hidden rather than deleted,
// so past bookings keep their history.
export async function PUT(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const b = await body(req);
    const { service, errors } = validateService(b);
    if (errors.length) return json({ error: errors[0] }, 400);
    const id = b.id && /^[a-z0-9-]{1,60}$/.test(b.id) ? b.id : null;
    return json({ service: await saveService(id, service) });
  });
}
