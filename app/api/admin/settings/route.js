import { isAdmin } from '@/lib/auth';
import { validateSettings, saveSettings } from '@/lib/settings';
import { json, handle, body } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function PUT(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const { settings, errors } = validateSettings(await body(req));
    if (errors.length) return json({ error: errors[0] }, 400);
    await saveSettings(settings);
    return json({ settings });
  });
}
