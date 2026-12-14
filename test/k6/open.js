import { openMaxVUs, openOptions } from './lib/config.js';
import { prepareUsers } from './setup.js';
import { ecommerceJourney } from './scenarios/journey.js';
import { sanitizedSummary } from './lib/summary.js';

export const options = openOptions;
export function setup() {
  return prepareUsers(openMaxVUs);
}
export function handleSummary(data) {
  return sanitizedSummary(data, 'test/k6/evidence/open-summary.json');
}
export default ecommerceJourney;
