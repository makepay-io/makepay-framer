# Setup

## 1. Add Component

Copy `components/MakePayButton.tsx` into a Framer Code file.

Set:

- Relay URL
- Product ID
- Label and styling

## 2. Deploy Relay

```bash
npm start
```

```bash
MAKEPAY_KEY_ID=...
MAKEPAY_KEY_SECRET=...
MAKEPAY_WEBHOOK_SECRET=...
MAKEPAY_PRODUCTS_JSON='{"launch_offer":{"title":"Launch Offer","amount":"29.00","currency":"USD"}}'
```

## 3. Configure Webhook

Point MakePay webhooks at:

```text
https://payments.example.com/makepay/webhooks
```

