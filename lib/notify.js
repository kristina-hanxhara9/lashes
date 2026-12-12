import { DateTime } from 'luxon';
import { TZ } from './availability.js';
import { formatGBP } from './services.js';

// Email goes through Resend, text messages through Twilio. Each one is skipped quietly
// when its keys are missing, so the site still works before they are set up.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (b) => DateTime.fromJSDate(new Date(b.starts_at)).setZone(TZ).toFormat("cccc d LLLL 'at' HH:mm");
const site = () => (process.env.SITE_URL || '').replace(/\/$/, '');

export async function sendEmail({ to, subject, html, text, replyTo }) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  // "to" may hold several addresses separated by commas, for example two admin inboxes.
  const list = String(to || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!key || !from || !list.length) return { skipped: true };
  const r = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: list, subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}

// UK mobile numbers typed as 07... become +447...
export function toE164(phone) {
  let p = String(phone || '').replace(/[\s()-]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (/^07\d{9}$/.test(p)) p = '+44' + p.slice(1);
  return /^\+\d{8,15}$/.test(p) ? p : null;
}

export async function sendText(phone, message) {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM;
  const to = toE164(phone);
  if (!sid || !token || !from || !to) return { skipped: true };
  const base = process.env.TWILIO_API_URL || 'https://api.twilio.com';
  const r = await fetch(`${base}/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, From: from, Body: message }),
  });
  if (!r.ok) throw new Error(`Twilio ${r.status}: ${await r.text()}`);
  return r.json();
}

function layout(title, rows, footer) {
  return `<!doctype html><html><body style="margin:0;background:#f4eee8;font-family:Arial,Helvetica,sans-serif;color:#2b1a1f">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="font-family:Georgia,serif;font-size:26px;color:#5c1734;margin:0 0 18px">Bonita Lashes</p>
<div style="background:#ffffff;border-radius:18px;padding:24px">
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;margin:0 0 14px">${esc(title)}</h1>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#5e4950">${esc(k)}</td><td style="padding:6px 0;text-align:right;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>
${footer ? `<p style="font-size:14px;color:#5e4950;margin:16px 0 0">${footer}</p>` : ''}
</div></div></body></html>`;
}

const rowsFor = (b) => {
  const rows = [['Treatment', b.service_name], ['When', when(b)], ['Price', formatGBP(b.price_pence)]];
  if (b.deposit_pence > 0) rows.push(['Deposit paid', formatGBP(b.deposit_pence)]);
  if (b.price_pence > b.deposit_pence) rows.push(['To pay at your appointment', formatGBP(b.price_pence - b.deposit_pence)]);
  return rows;
};

// Runs every channel and never throws: a failed email must not undo a paid booking.
async function settle(tasks) {
  const results = await Promise.allSettled(tasks);
  results.forEach((r) => { if (r.status === 'rejected') console.error('Notification failed:', r.reason); });
  return results;
}

export function notifyConfirmed(b) {
  const first = String(b.name).split(' ')[0];
  const owner = process.env.OWNER_EMAIL;
  return settle([
    sendEmail({
      to: b.email, replyTo: owner?.split(',')[0].trim(),
      subject: `Booked: ${b.service_name}, ${when(b)}`,
      html: layout(`You are booked in, ${first}`, rowsFor(b), 'Please arrive with clean lashes and no eye makeup. To change your appointment, reply to this email.'),
      text: `You are booked in, ${first}. ${b.service_name}, ${when(b)}. Reply to this email to change your appointment.`,
    }),
    sendEmail({
      to: owner, replyTo: b.email,
      subject: `New booking: ${b.name}, ${when(b)}`,
      html: layout('New booking', [...rowsFor(b), ['Client', b.name], ['Phone', b.phone], ['Email', b.email], ...(b.notes ? [['Notes', b.notes]] : [])], site() ? `<a href="${esc(site())}/admin" style="color:#5c1734">Open your bookings</a>` : ''),
      text: `New booking from ${b.name} (${b.phone}, ${b.email}). ${b.service_name}, ${when(b)}.${b.notes ? ' Notes: ' + b.notes : ''}`,
    }),
    sendText(b.phone, `Bonita Lashes: you're booked for ${b.service_name} on ${when(b)}. See you then!`),
  ]);
}

export function notifyCancelled(b, refunded) {
  return settle([
    sendEmail({
      to: b.email, replyTo: process.env.OWNER_EMAIL?.split(',')[0].trim(),
      subject: `Cancelled: ${b.service_name}, ${when(b)}`,
      html: layout('Your appointment has been cancelled', [['Treatment', b.service_name], ['When', when(b)]], refunded ? 'Your deposit has been refunded. It can take 5 to 10 days to reach your account.' : 'Please reply to this email if you have any questions.'),
      text: `Your ${b.service_name} on ${when(b)} has been cancelled.${refunded ? ' Your deposit has been refunded.' : ''}`,
    }),
    sendText(b.phone, `Bonita Lashes: your ${b.service_name} on ${when(b)} has been cancelled.${refunded ? ' Your deposit has been refunded.' : ''}`),
  ]);
}

export function notifyReminder(b) {
  const first = String(b.name).split(' ')[0];
  return settle([
    sendEmail({
      to: b.email, replyTo: process.env.OWNER_EMAIL?.split(',')[0].trim(),
      subject: `Reminder: ${b.service_name}, ${when(b)}`,
      html: layout(`See you soon, ${first}`, rowsFor(b), 'Please arrive with clean lashes and no eye makeup or mascara.'),
      text: `Reminder: ${b.service_name}, ${when(b)}. Please arrive with clean lashes and no eye makeup.`,
    }),
    sendText(b.phone, `Bonita Lashes reminder: ${b.service_name} on ${when(b)}. Please come with clean lashes and no eye makeup.`),
  ]);
}
