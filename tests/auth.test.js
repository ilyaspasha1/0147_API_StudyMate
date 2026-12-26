const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models');
const {
  resetTestDatabase,
  createAdminUser,
  registerStudent,
  closeTestDatabase,
} = require('./helpers/testDb');

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe('Authentication, Token Rotation, Logout & Profile', () => {
  test('registers a new student account and never exposes passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@studymate.local',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('alice@studymate.local');
    expect(res.body.data.user.role).toBe('STUDENT');
    expect(res.body.data.user.accountStatus).toBe('ACTIVE');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
  });

  test('rejects duplicate email registration with 409', async () => {
    await registerStudent(request, app, { email: 'dup@studymate.local' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'dup@studymate.local',
      password: 'Password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid email and weak password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  test('rejects public registration attempting ADMIN role escalation with 403', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky Admin',
      email: 'sneaky@studymate.local',
      password: 'Password123',
      role: 'ADMIN',
    });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('logs in valid student and rejects wrong password with 401', async () => {
    await registerStudent(request, app, {
      email: 'bob@studymate.local',
      password: 'Password123',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'bob@studymate.local',
      password: 'WrongPassword1',
    });
    expect(badRes.status).toBe(401);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'bob@studymate.local',
      password: 'Password123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.accessToken).toBeTruthy();
    expect(okRes.body.data.refreshToken).toBeTruthy();
  });

  test('logs in seeded admin user', async () => {
    const { user, password } = await createAdminUser();
    const res = await request(app).post('/api/auth/login').send({
      email: user.email,
      password,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('ADMIN');
    expect(res.body.data.accessToken).toBeTruthy();
  });

  test('blocks deactivated student from logging in with 403', async () => {
    const auth = await registerStudent(request, app, { email: 'inactive@studymate.local' });
    await User.update({ accountStatus: 'INACTIVE' }, { where: { id: auth.user.id } });

    const res = await request(app).post('/api/auth/login').send({
      email: 'inactive@studymate.local',
      password: 'Password123',
    });
    expect(res.status).toBe(403);
  });

  test('rotates refresh token and rejects reuse of revoked token', async () => {
    const auth = await registerStudent(request, app);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: auth.refreshToken });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).not.toBe(auth.refreshToken);

    // Reusing the old rotated refresh token must fail
    const reuseRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: auth.refreshToken });
    expect(reuseRes.status).toBe(401);
  });

  test('logout revokes refresh token', async () => {
    const auth = await registerStudent(request, app);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ refreshToken: auth.refreshToken });
    expect(logoutRes.status).toBe(200);

    const refreshAfterLogout = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: auth.refreshToken });
    expect(refreshAfterLogout.status).toBe(401);
  });

  test('protected endpoints reject missing or invalid bearer tokens with 401', async () => {
    const noTokenRes = await request(app).get('/api/profile');
    expect(noTokenRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badTokenRes.status).toBe(401);
  });

  test('GET and PUT /api/profile update allowed fields only and change password securely', async () => {
    const auth = await registerStudent(request, app, {
      name: 'Original Name',
      email: 'profile@studymate.local',
      password: 'Password123',
    });

    const getRes = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${auth.accessToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.name).toBe('Original Name');

    const updateRes = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({
        name: 'Updated Name',
        role: 'ADMIN',
        accountStatus: 'INACTIVE',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.name).toBe('Updated Name');
    expect(updateRes.body.data.role).toBe('STUDENT');
    expect(updateRes.body.data.accountStatus).toBe('ACTIVE');

    const pwdRes = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
      });
    expect(pwdRes.status).toBe(200);

    const relogin = await request(app).post('/api/auth/login').send({
      email: 'profile@studymate.local',
      password: 'NewPassword456',
    });
    expect(relogin.status).toBe(200);
  });
});
