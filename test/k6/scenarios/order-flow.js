import { request, requireToken } from '../lib/client.js';

export function createAndReadOrder(data) {
  const user = data && data.users ? data.users[__VU - 1] : null;
  const token = requireToken(user, 'criação de pedido');

  const catalog = request('GET', '/products?limit=1', 'products.list.for_order', 200, {
    validate: (body) => Boolean(body && Array.isArray(body.items) && body.items.length > 0),
  });
  if (!catalog.ok) return;
  const product = catalog.data.items[0];

  const added = request('POST', '/cart/items', 'cart.items.add_for_order', 201, {
    token,
    body: { productId: product.id, quantity: 1 },
    validate: (body) => Boolean(body && Array.isArray(body.items) && body.items.some((item) => item.productId === product.id && item.quantity === 1)),
  });
  if (!added.ok) return;

  const created = request('POST', '/orders', 'orders.create', 201, {
    token,
    validate: (body) => Boolean(body && Number.isInteger(body.id) && body.userId === user.userId && body.status === 'PENDING'),
  });
  if (!created.ok) return;

  request('GET', `/orders/${created.data.id}`, 'orders.detail', 200, {
    token,
    validate: (body) => Boolean(body && body.id === created.data.id && body.userId === user.userId),
  });
}
