import { closedMaxVUs, closedOptions } from './lib/config.js';
import { prepareUsers } from './setup.js';
import { ecommerceJourney } from './scenarios/journey.js';
import { sanitizedSummary } from './lib/summary.js';

export const options = closedOptions;
export function setup() {
  return prepareUsers(closedMaxVUs);
}
export function handleSummary(data) {
  return sanitizedSummary(data, 'test/k6/evidence/closed-summary.json');
}
export default ecommerceJourney;
