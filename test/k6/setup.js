import { request } from './lib/client.js';
import { testPassword } from './lib/config.js';

function requiredData(result, endpoint) {
  if (!result.ok) {
    throw new Error(`Falha na preparação em ${endpoint}; consulte checks e métricas da fase setup.`);
  }
  return result.data;
}

export function prepareUsers(userCount) {
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const users = [];

  for (let index = 0; index < userCount; index += 1) {
    const email = `k6-${runId}-${index}@example.test`;
    const registration = request('POST', '/auth/register', 'auth.register', 201, {
      phase: 'setup',
      body: { name: `K6 user ${index + 1}`, email, password: testPassword },
      validate: (data) => Boolean(data && data.user && Number.isInteger(data.user.id) && data.user.email === email),
    });
    requiredData(registration, 'POST /auth/register');

    const login = request('POST', '/auth/login', 'auth.login', 200, {
      phase: 'setup',
      body: { email, password: testPassword },
      validate: (data) => Boolean(data && typeof data.token === 'string' && data.token && data.user && data.user.email === email),
    });
    const data = requiredData(login, 'POST /auth/login');
    users.push({ token: data.token, userId: data.user.id });
  }

  return { users };
}
