# Bonita Lashes booking site

Clients choose a treatment, pick a live free time, pay a deposit with Stripe and get a confirmation email.
Bonita manages everything at `/admin`: bookings, blocked time, services and prices, photos, opening hours and the deposit.

## How the parts connect

| Part | Job | Cost |
| --- | --- | --- |
| Netlify | Hosts the site and runs the hourly reminder job | Free plan |
| Neon | Postgres database for bookings, services, settings and photos | Free plan |
| Stripe | Takes the deposit through Stripe Checkout, then tells the site it was paid | Per payment fee only |
| Resend | Sends confirmation, cancellation and reminder emails | Free up to 100 emails a day |
| Twilio | Optional text messages | Pay per text |

Prices live in this site's database, not in Stripe. When a client pays, the site tells Stripe the exact amount to charge,
so changing a price in `/admin` is all Bonita needs to do.

## Setup

1. **Neon**: create a project and copy the connection string into `DATABASE_URL`. Tables are created automatically on first visit.
2. **Netlify**: import this repository. Add every variable from `.env.example` under Site configuration, Environment variables.
3. **Stripe**: Developers, API keys, copy the secret key into `STRIPE_SECRET_KEY`.
   Developers, Webhooks, add an endpoint `https://YOUR-SITE/api/stripe/webhook` with the events
   `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded` and
   `checkout.session.async_payment_failed`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
4. **Resend**: add and verify the domain, create an API key for `RESEND_API_KEY`, and set `EMAIL_FROM` to an address on that domain.
   Set `OWNER_EMAIL` to where Bonita wants new booking alerts. For more than one inbox, separate them with commas, for example `bonita@example.com,bookings@example.com`.
5. **Domain**: point it at Netlify and set `SITE_URL` to it.
6. **Texts (optional)**: add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_FROM`. Without them, texts are skipped.
7. Set `CRON_SECRET` to a long random string. The reminder job in `netlify/functions/reminders.mjs` uses it.

Test with Stripe test keys first, book with card `4242 4242 4242 4242`, then switch to live keys.

## Local development

```
cp .env.example .env.local   # then fill it in
npm install
npm run dev
npm test
```
