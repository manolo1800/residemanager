import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '20s', target: 50 },
    { duration: '40s', target: 100 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<250'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3001/api';

export default function () {
  const payload = JSON.stringify({
    email: 'admin@sgc.app',
    password: 'Admin1234*!',
  });

  const res = http.post(`${BASE_URL}/v1/auth/login`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  check(res, {
    'auth status is 200': (r) => r.status === 200,
    'has accessToken': (r) => JSON.parse(r.body).tokens.accessToken !== undefined,
  });

  sleep(1);
}
