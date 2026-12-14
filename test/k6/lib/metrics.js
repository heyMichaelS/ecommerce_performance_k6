import { Counter, Rate, Trend } from 'k6/metrics';

export const endpointDuration = new Trend('endpoint_duration', true);
export const applicationErrors = new Rate('application_errors');
export const transportErrors = new Rate('transport_errors');
export const scriptErrors = new Counter('script_errors');
export const endpointRequests = new Counter('endpoint_requests');
