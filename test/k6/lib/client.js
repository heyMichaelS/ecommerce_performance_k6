import http from 'k6/http';
import { check } from 'k6';
import { apiUrl } from './config.js';
import {
  applicationErrors,
  endpointDuration,
  endpointRequests,
  scriptErrors,
  transportErrors,
} from './metrics.js';

export function request(method, path, endpoint, expectedStatus, options = {}) {
  const phase = options.phase || 'journey';
  const tags = { endpoint, phase };
  const headers = { Accept: 'application/json' };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = http.request(
    method,
    `${apiUrl}${path}`,
    options.body === undefined ? null : JSON.stringify(options.body),
    { headers, tags },
  );
  const transportFailure = response.status === 0;
  const statusValid = response.status === expectedStatus;
  let data;
  let jsonValid = true;
  if (statusValid && options.validate) {
    try {
      data = JSON.parse(response.body);
    } catch (error) {
      jsonValid = false;
    }
  }
  const contentValid = !options.validate || (jsonValid && options.validate(data));
  const applicationFailure = !transportFailure && (!statusValid || !contentValid);

  endpointRequests.add(1, tags);
  endpointDuration.add(response.timings.duration, tags);
  applicationErrors.add(applicationFailure, tags);
  transportErrors.add(transportFailure, tags);

  check(response, {
    [`${endpoint}: HTTP ${expectedStatus}`]: () => statusValid,
    [`${endpoint}: conteúdo esperado`]: () => !statusValid || contentValid,
  }, tags);

  return { response, data, ok: statusValid && contentValid };
}

export function requireToken(user, endpoint) {
  if (!user || typeof user.token !== 'string' || !user.token) {
    scriptErrors.add(1, { endpoint, phase: 'journey' });
    throw new Error(`Token de teste ausente para ${endpoint}; verifique setup() e o tamanho do pool.`);
  }
  return user.token;
}
