function positiveInteger(name, fallback) {
  const value = Number(__ENV[name] || fallback);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} deve ser um inteiro positivo.`);
  }
  return value;
}

function positiveNumber(name, fallback) {
  const value = Number(__ENV[name] || fallback);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} deve ser um número positivo.`);
  }
  return value;
}

export const apiUrl = (__ENV.K6_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
export const testPassword = __ENV.K6_TEST_PASSWORD || 'K6-local-test-2026';
export const thinkTimeSeconds = positiveNumber('K6_THINK_TIME_SECONDS', 0.2);

export const closedMaxVUs = positiveInteger('K6_CLOSED_MAX_VUS', 20);
export const openPreAllocatedVUs = positiveInteger('K6_OPEN_PRE_ALLOCATED_VUS', 50);
export const openMaxVUs = positiveInteger('K6_OPEN_MAX_VUS', 100);
export const smokeVUs = positiveInteger('K6_SMOKE_VUS', 1);

const endpointSloThresholds = {};
[
  'products.list',
  'products.search',
  'products.detail',
  'products.stock',
  'cart.items.add',
  'cart.get',
  'cart.items.remove',
  'orders.list',
].forEach((endpoint) => {
  endpointSloThresholds[`endpoint_duration{endpoint:${endpoint},phase:journey}`] = ['avg<400'];
  endpointSloThresholds[`application_errors{endpoint:${endpoint},phase:journey}`] = ['rate<0.01'];
});

const commonThresholds = {
  ...endpointSloThresholds,
  'endpoint_duration{phase:journey}': ['avg<400'],
  'application_errors{phase:journey}': ['rate<0.01'],
  'transport_errors{phase:journey}': ['rate<0.01'],
  script_errors: ['count==0'],
};

export const smokeOptions = {
  scenarios: {
    smoke: {
      executor: 'shared-iterations',
      vus: smokeVUs,
      iterations: 1,
      maxDuration: __ENV.K6_SMOKE_MAX_DURATION || '2m',
    },
  },
  thresholds: {
    ...commonThresholds,
    'endpoint_duration{endpoint:products.list.for_order,phase:journey}': ['avg<400'],
    'endpoint_duration{endpoint:cart.items.add_for_order,phase:journey}': ['avg<400'],
    'endpoint_duration{endpoint:orders.create,phase:journey}': ['avg<400'],
    'endpoint_duration{endpoint:orders.detail,phase:journey}': ['avg<400'],
    'application_errors{endpoint:products.list.for_order,phase:journey}': ['rate<0.01'],
    'application_errors{endpoint:cart.items.add_for_order,phase:journey}': ['rate<0.01'],
    'application_errors{endpoint:orders.create,phase:journey}': ['rate<0.01'],
    'application_errors{endpoint:orders.detail,phase:journey}': ['rate<0.01'],
    dropped_iterations: ['count==0'],
  },
};

export const closedOptions = {
  scenarios: {
    closed_workload: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: __ENV.K6_CLOSED_RAMP_UP || '1m', target: closedMaxVUs },
        { duration: __ENV.K6_CLOSED_HOLD || '2m', target: closedMaxVUs },
        { duration: __ENV.K6_CLOSED_RAMP_DOWN || '1m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    ...commonThresholds,
    dropped_iterations: ['count==0'],
  },
};

export const openOptions = {
  scenarios: {
    open_workload: {
      executor: 'constant-arrival-rate',
      rate: positiveInteger('K6_OPEN_RATE', 10),
      timeUnit: '1s',
      duration: __ENV.K6_OPEN_DURATION || '1m',
      preAllocatedVUs: openPreAllocatedVUs,
      maxVUs: openMaxVUs,
      gracefulStop: '30s',
    },
  },
  thresholds: {
    ...commonThresholds,
    dropped_iterations: ['count==0'],
  },
};
