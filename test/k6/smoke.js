import { smokeOptions, smokeVUs } from './lib/config.js';
import { prepareUsers } from './setup.js';
import { ecommerceJourney } from './scenarios/journey.js';
import { createAndReadOrder } from './scenarios/order-flow.js';
import { sanitizedSummary } from './lib/summary.js';

export const options = smokeOptions;
export function setup() {
  return prepareUsers(smokeVUs);
}
export function handleSummary(data) {
  return sanitizedSummary(data, 'test/k6/evidence/smoke-summary.json');
}
export default function smoke(data) {
  ecommerceJourney(data);
  createAndReadOrder(data);
}
