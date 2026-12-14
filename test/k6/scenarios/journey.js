import { sleep } from 'k6';
import { searchTerms } from '../data/search-data.js';
import { thinkTimeSeconds } from '../lib/config.js';
import { request, requireToken } from '../lib/client.js';

function think() {
  sleep(thinkTimeSeconds + Math.random() * thinkTimeSeconds);
}

function getUser(data) {
  const user = data && data.users ? data.users[__VU - 1] : null;
  return user;
}

export function ecommerceJourney(data) {
  const user = getUser(data);
  const token = requireToken(user, 'jornada eCommerce');

  const catalog = request('GET', '/products?limit=10', 'products.list', 200, {
    validate: (body) => Boolean(body && Array.isArray(body.items) && body.items.length > 0),
  });
  if (!catalog.ok) return;
  const product = catalog.data.items[(__VU + __ITER) % catalog.data.items.length];
  if (!product || !Number.isInteger(product.id)) {
    return;
  }
  think();

  const term = searchTerms[(__VU + __ITER) % searchTerms.length];
  request('GET', `/search/products?q=${encodeURIComponent(term)}&limit=10`, 'products.search', 200, {
    validate: (body) => Boolean(body && Array.isArray(body.items)),
  });
  think();

  request('GET', `/products/${product.id}`, 'products.detail', 200, {
    validate: (body) => Boolean(body && body.id === product.id && typeof body.name === 'string'),
  });
  think();

  request('GET', `/products/${product.id}/stock`, 'products.stock', 200, {
    validate: (body) => Boolean(body && body.productId === product.id && Number.isInteger(body.stock) && body.stock >= 0),
  });
  think();

  const added = request('POST', '/cart/items', 'cart.items.add', 201, {
    token,
    body: { productId: product.id, quantity: 1 },
    validate: (body) => Boolean(body && Array.isArray(body.items) && body.items.some((item) => item.productId === product.id && item.quantity === 1)),
  });
  if (added.ok) {
    think();
    request('GET', '/cart', 'cart.get', 200, {
      token,
      validate: (body) => Boolean(body && Array.isArray(body.items) && body.items.some((item) => item.productId === product.id)),
    });
    think();
    request('DELETE', `/cart/items/${product.id}`, 'cart.items.remove', 204, { token });
  }
  think();

  request('GET', '/orders', 'orders.list', 200, {
    token,
    validate: (body) => Boolean(body && Array.isArray(body.items)),
  });
}

export default function journey(data) {
  ecommerceJourney(data);
}
