import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyMakePayWebhook } from '../server/makepay.js';
import { buildPayload, loadProducts } from '../server/relay.js';

test('component posts product IDs to relay', () => {
  const component = readFileSync('components/MakePayButton.tsx', 'utf8');
  assert.match(component, /addPropertyControls/);
  assert.match(component, /\/checkout/);
  assert.match(component, /productId/);
});

test('loads product catalog from env JSON', () => {
  const products = loadProducts({ MAKEPAY_PRODUCTS_JSON: '{"pro":{"title":"Pro","amount":"19.00","currency":"USD"}}' });
  assert.equal(products.pro.amount, '19.00');
});

test('builds MakePay payload with server-owned price', () => {
  const payload = buildPayload({ title: 'Pro', amount: '19.00', currency: 'USD' }, 'pro', { sourceUrl: 'https://site.example' });
  assert.equal(payload.amount, '19.00');
  assert.equal(payload.metadata.source, 'framer');
  assert.equal(payload.metadata.productId, 'pro');
});

test('verifies MakePay webhook signatures', () => {
  const rawBody = '{"type":"payment.succeeded"}';
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', 'webhook_secret').update(`${timestamp}.${rawBody}`).digest('hex');
  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'webhook_secret', timestamp), true);
  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'wrong_secret', timestamp), false);
});

