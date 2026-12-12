import { isAdmin } from '@/lib/auth';
import { overview } from '@/lib/admin';
import { getSettings } from '@/lib/settings';
import { json, handle } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    return json({ ...(await overview()), settings: await getSettings(), stripe: !!process.env.STRIPE_SECRET_KEY });
  });
}
