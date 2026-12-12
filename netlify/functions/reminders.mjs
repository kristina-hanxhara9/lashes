// Runs every hour on Netlify and asks the site to send any reminders that are due.
export default async () => {
  const base = process.env.SITE_URL || process.env.URL;
  const r = await fetch(`${base}/api/cron/reminders`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  console.log('reminders', r.status, await r.text());
};

export const config = { schedule: '@hourly' };
