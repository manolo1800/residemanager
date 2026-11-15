import http from 'k6/http';
import { check, sleep } from 'k6';

// 500 req/s target with p95 < 300ms SLA (as required by docs/13-TESTING-QA.md)
export const options = {
  stages: [
    { duration: '30s', target: 50 },   // Warm-up to 50 users
    { duration: '1m', target: 200 },   // Ramp-up to 200 users
    { duration: '2m', target: 500 },   // Peak stress at 500 req/s
    { duration: '30s', target: 0 },    // Cool down
  ],
  thresholds: {
    // 95% of requests must complete below 300ms
    http_req_duration: ['p(95)<300'],
    // Error rate must be less than 1%
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3001/api';

export function setup() {
  // Login to acquire Bearer token for protected endpoints
  const loginRes = http.post(
    `${BASE_URL}/v1/auth/login`,
    JSON.stringify({
      email: 'admin@sgc.app',
      password: 'Admin1234*!',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );

  check(loginRes, {
    'login setup status is 200': (r) => r.status === 200,
  });

  const body = JSON.parse(loginRes.body);
  return {
    token: body.tokens.accessToken,
    condoId: body.condominium ? body.condominium.id : null,
  };
}

export default function (data) {
  const params = {
    headers: {
      Authorization: `Bearer ${data.token}`,
      'Content-Type': 'application/json',
    },
  };

  // 1. Health check endpoint
  const healthRes = http.get(`${BASE_URL}/v1/health`);
  check(healthRes, {
    'health status is 200': (r) => r.status === 200,
  });

  // 2. Audit logs listing
  const auditRes = http.get(`${BASE_URL}/v1/audit-logs?page=1&limit=10`, params);
  check(auditRes, {
    'audit-logs status is 200': (r) => r.status === 200,
    'audit-logs has data array': (r) => JSON.parse(r.body).data !== undefined,
  });

  // 3. Reports morosity overview (if condoId available)
  if (data.condoId) {
    const morosityRes = http.get(
      `${BASE_URL}/v1/reports/morosity?condominiumId=${data.condoId}`,
      params
    );
    check(morosityRes, {
      'morosity report status is 200': (r) => r.status === 200,
    });
  }

  sleep(0.5);
}
