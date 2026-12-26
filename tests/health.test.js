const request = require('supertest');
const app = require('../src/app');
const { closeTestDatabase } = require('./helpers/testDb');

afterAll(async () => {
  await closeTestDatabase();
});

describe('Health & General Error Handling', () => {
  test('GET /api/health returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('studymate-api');
  });

  test('Unknown route returns 404 with consistent error envelope', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });

  test('Malformed JSON body returns 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad-json');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Malformed JSON/i);
  });

  test('Security headers are applied by Helmet', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
