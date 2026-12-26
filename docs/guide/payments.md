# Payments

The kit takes payments with **Stripe** (dollars, cards abroad, subscriptions) or **Xendit** (rupiah, bank,
e-wallet and card in Indonesia, one-time payments). An admin chooses the provider in **Site settings**, under
*Payments*. Nothing is charged until one is chosen.

## 1. Put the keys in the environment

Keys never go in the database. Put them in `.env` (or the settings of your host):

| Provider | Variables |
| --- | --- |
| Stripe | `STRIPE_SECRET_KEY` (secret key, `sk_...`) and `STRIPE_WEBHOOK_SECRET` (the signing secret of the webhook, `whsec_...`) |
| Xendit | `XENDIT_SECRET_KEY` and `XENDIT_CALLBACK_TOKEN` (the callback token, shown in the Xendit dashboard) |

The site settings say *Keys set* when the variables of the chosen provider are there. They never show the keys.

## 2. Add the webhook address at the provider

The provider tells the site when a payment is done. Give it this address, with your own domain:

- Stripe: `https://your-domain/api/payments/stripe`. Choose the events `checkout.session.completed`,
  `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`,
  `customer.subscription.updated` and `customer.subscription.deleted`.
- Xendit: `https://your-domain/api/payments/xendit`, as the invoice callback. Xendit sends the callback token
  with every message, and a message without it is refused.

For a test on your computer, use the command line of each provider (`stripe listen --forward-to
localhost:3000/api/payments/stripe`) or a tunnel.

## 3. Choose the plans

The plans are in `src/config/payments.ts`: name, price in cents (dollars) and in rupiah. Xendit takes one-time
payments only; a plan with a monthly repeat can be bought with Stripe.

<!-- samples:start -->
## What the sample shows

`/dashboard/samples/billing` lists the plans and the payments of the tenant, with their status. A subscription can be
ended there: it runs until the month that is paid is over. Copy it into your
own feature, or remove it with `npm run samples:remove`. The payment code in `src/lib/server/services/payment.service.ts`
stays.
<!-- samples:end -->
