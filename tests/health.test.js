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

  test('trust proxy defaults to disabled and is opt-in via parseTrustProxy / createApp', async () => {
    const { env, parseTrustProxy } = require('../src/config/env');

    expect(app.get('trust proxy')).toBe(false);
    expect(parseTrustProxy(undefined)).toBe(false);
    expect(parseTrustProxy('')).toBe(false);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('0')).toBe(false);
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy('2')).toBe(2);
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('loopback')).toBe('loopback');

    const express = require('express');
    const untrustedApp = app.createApp({ ...env, trustProxy: false, isTest: true });
    const trustedApp = app.createApp({ ...env, trustProxy: 1, isTest: true });

    expect(untrustedApp.get('trust proxy')).toBe(false);
    expect(trustedApp.get('trust proxy')).toBe(1);

    const untrustedProbe = express();
    untrustedProbe.set('trust proxy', untrustedApp.get('trust proxy'));
    untrustedProbe.get('/__test-ip', (req, res) => res.json({ ip: req.ip }));

    const trustedProbe = express();
    trustedProbe.set('trust proxy', trustedApp.get('trust proxy'));
    trustedProbe.get('/__test-ip', (req, res) => res.json({ ip: req.ip }));

    const spoofedIp = '203.0.113.42';
    const untrustedRes = await request(untrustedProbe)
      .get('/__test-ip')
      .set('X-Forwarded-For', spoofedIp);
    expect(untrustedRes.status).toBe(200);
    expect(untrustedRes.body.ip).not.toBe(spoofedIp);

    const trustedRes = await request(trustedProbe)
      .get('/__test-ip')
      .set('X-Forwarded-For', spoofedIp);
    expect(trustedRes.status).toBe(200);
    expect(trustedRes.body.ip).toBe(spoofedIp);
  });
});
