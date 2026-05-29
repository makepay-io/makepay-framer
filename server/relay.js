import { createServer } from 'node:http';
import { createMakePayPaymentLink, verifyMakePayWebhook } from './makepay.js';

export function loadProducts(env = process.env) {
  if (env.MAKEPAY_PRODUCTS_JSON) return JSON.parse(env.MAKEPAY_PRODUCTS_JSON);
  return { launch_offer: { title: 'Launch Offer', amount: '29.00', currency: 'USD' } };
}

export function buildPayload(product, productId, metadata = {}) {
  return {
    title: product.title,
    amount: product.amount,
    currency: product.currency || 'USD',
    returnUrl: product.returnUrl,
    successUrl: product.successUrl || product.returnUrl,
    failureUrl: product.failureUrl || product.returnUrl,
    metadata: { ...metadata, source: 'framer', productId },
  };
}

export function createRelayServer(env = process.env, fetchImpl = fetch) {
  const products = loadProducts(env);
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
      if (request.method === 'OPTIONS') {
        writeCors(response, 204);
        return;
      }
      if (request.method === 'POST' && url.pathname === '/checkout') {
        const body = await readJson(request);
        const product = products[body.productId];
        if (!product) {
          writeJson(response, 404, { error: 'Unknown product.' });
          return;
        }
        const paymentLink = await createMakePayPaymentLink(env, buildPayload(product, body.productId, body.metadata), fetchImpl);
        writeJson(response, 200, paymentLink);
        return;
      }
      if (request.method === 'POST' && url.pathname === '/makepay/webhooks') {
        const rawBody = await readText(request);
        const valid = verifyMakePayWebhook(rawBody, request.headers['x-makepay-signature'], env.MAKEPAY_WEBHOOK_SECRET);
        if (!valid) {
          writeJson(response, 401, { error: 'Invalid MakePay signature.' });
          return;
        }
        writeJson(response, 202, { received: true });
        return;
      }
      writeJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      writeJson(response, 500, { error: error.message });
    }
  });
}

async function readJson(request) {
  const text = await readText(request);
  return text ? JSON.parse(text) : {};
}

async function readText(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST,OPTIONS',
    'access-control-allow-headers': 'content-type,x-makepay-signature',
  };
}

function writeJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json', ...corsHeaders() });
  response.end(JSON.stringify(body));
}

function writeCors(response, statusCode) {
  response.writeHead(statusCode, corsHeaders());
  response.end();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 8787);
  createRelayServer().listen(port, () => console.log(`MakePay Framer relay listening on :${port}`));
}

