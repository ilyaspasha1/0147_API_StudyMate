const request = require('supertest');
const app = require('../src/app');
const {
  resetTestDatabase,
  createAdminUser,
  registerStudent,
  closeTestDatabase,
} = require('./helpers/testDb');

let adminTokens;
let studentA;
let studentB;

beforeEach(async () => {
  await resetTestDatabase();
  const { user: adminUser, password: adminPassword } = await createAdminUser();
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: adminUser.email,
    password: adminPassword,
  });
  adminTokens = adminLogin.body.data;

  studentA = await registerStudent(request, app, {
    name: 'Alice Student',
    email: 'alice@studymate.local',
    password: 'Password123',
  });
  studentB = await registerStudent(request, app, {
    name: 'Bob Student',
    email: 'bob@studymate.local',
    password: 'Password123',
  });
});

afterAll(async () => {
  await closeTestDatabase();
});

describe('Admin APIs, RBAC Restrictions & ActivityLog Monitoring', () => {
  test('Student role is blocked from all /api/admin endpoints with 403', async () => {
    const endpoints = [
      ['get', '/api/admin/dashboard'],
      ['get', '/api/admin/students'],
      ['get', '/api/admin/courses'],
      ['get', '/api/admin/assignments'],
      ['get', '/api/admin/activity-logs'],
    ];

    for (const [method, url] of endpoints) {
      const res = await request(app)[method](url).set('Authorization', `Bearer ${studentA.accessToken}`);
      expect(res.status).toBe(403);
    }
  });

  test('Admin role is blocked from Student-private notes, schedules, and resources with 403', async () => {
    for (const url of ['/api/notes', '/api/schedules', '/api/resources', '/api/dashboard']) {
      const res = await request(app).get(url).set('Authorization', `Bearer ${adminTokens.accessToken}`);
      expect(res.status).toBe(403);
    }
  });

  test('Admin manages student accounts, deactivates/reactivates, and revokes tokens', async () => {
    const listRes = await request(app)
      .get('/api/admin/students?search=Alice')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].email).toBe('alice@studymate.local');

    const detailRes = await request(app)
      .get(`/api/admin/students/${studentA.user.id}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.coursesCount).toBe(0);

    // Update student name
    const updRes = await request(app)
      .put(`/api/admin/students/${studentA.user.id}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({ name: 'Alice Updated' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.name).toBe('Alice Updated');

    // Deactivate student
    const deactivateRes = await request(app)
      .patch(`/api/admin/students/${studentA.user.id}/status`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({ accountStatus: 'INACTIVE' });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.accountStatus).toBe('INACTIVE');

    // Deactivated student immediately blocked on protected route & refresh
    const profileWhileInactive = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(profileWhileInactive.status).toBe(403);

    const refreshWhileInactive = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: studentA.refreshToken });
    expect(refreshWhileInactive.status).toBe(401);

    // Reactivate student
    const reactivateRes = await request(app)
      .patch(`/api/admin/students/${studentA.user.id}/status`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({ accountStatus: 'ACTIVE' });
    expect(reactivateRes.status).toBe(200);

    const relogin = await request(app).post('/api/auth/login').send({
      email: 'alice@studymate.local',
      password: 'Password123',
    });
    expect(relogin.status).toBe(200);
  });

  test('Admin performs cross-student Course & Assignment CRUDS and records read-only ActivityLogs', async () => {
    // Admin creates course for Student A
    const createCourseRes = await request(app)
      .post('/api/admin/courses')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({
        userId: studentA.user.id,
        courseName: 'Algorithms',
        courseCode: 'CS401',
        lecturer: 'Dr. Smith',
        semester: 'Semester 5',
      });
    expect(createCourseRes.status).toBe(201);
    const courseId = createCourseRes.body.data.id;

    // Student B creates own course
    await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentB.accessToken}`)
      .send({
        courseName: 'UI Design',
        courseCode: 'UX204',
        semester: 'Semester 5',
      });

    // Admin sees both courses across students
    const allCourses = await request(app)
      .get('/api/admin/courses')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(allCourses.status).toBe(200);
    expect(allCourses.body.meta.total).toBe(2);

    // Admin creates assignment for Student A's course
    const mismatchRes = await request(app)
      .post('/api/admin/assignments')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({
        userId: studentB.user.id,
        courseId,
        title: 'Owner Mismatch Task',
        dueDate: '2027-01-30T10:00:00.000Z',
      });
    expect(mismatchRes.status).toBe(400);

    const createAssignRes = await request(app)
      .post('/api/admin/assignments')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({
        courseId,
        title: 'Graph Traversal Homework',
        dueDate: '2027-01-30T10:00:00.000Z',
        status: 'Planned',
      });
    expect(createAssignRes.status).toBe(201);
    const assignmentId = createAssignRes.body.data.id;
    expect(createAssignRes.body.data.userId).toBe(studentA.user.id);

    // Admin updates and deletes assignment
    const updAssign = await request(app)
      .put(`/api/admin/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({ status: 'In Progress' });
    expect(updAssign.status).toBe(200);

    const delAssign = await request(app)
      .delete(`/api/admin/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(delAssign.status).toBe(200);

    // Admin dashboard statistics & recent activity
    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.totalStudents).toBe(2);
    expect(dashRes.body.data.summary.totalCourses).toBe(2);
    expect(dashRes.body.data.summary.totalAssignments).toBe(0);
    expect(dashRes.body.data.recentActivities.length).toBeGreaterThanOrEqual(4);

    // Activity logs are read-only
    const logsRes = await request(app)
      .get('/api/admin/activity-logs')
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(logsRes.status).toBe(200);
    const firstLogId = logsRes.body.data[0].id;

    const editLog = await request(app)
      .put(`/api/admin/activity-logs/${firstLogId}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({ description: 'Tampered' });
    expect(editLog.status).toBe(404);

    const deleteLog = await request(app)
      .delete(`/api/admin/activity-logs/${firstLogId}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`);
    expect(deleteLog.status).toBe(404);
  });

  test('reassigning a course owner transfers assignments and unlinks Student A private notes, schedules, and resources', async () => {
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Confidential Course',
        courseCode: 'SEC404',
        semester: 'Semester 5',
      });
    expect(courseRes.status).toBe(201);
    const courseId = courseRes.body.data.id;

    const assignmentRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseId,
        title: 'Course Assignment',
        dueDate: '2027-02-20T12:00:00.000Z',
        status: 'Planned',
      });
    expect(assignmentRes.status).toBe(201);

    const noteRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseId,
        title: 'Private Note A',
        content: 'Student A private study note',
      });
    expect(noteRes.status).toBe(201);

    const scheduleRes = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseId,
        title: 'Private Schedule A',
        sessionDate: '2027-02-18',
        startTime: '10:00',
        duration: 60,
      });
    expect(scheduleRes.status).toBe(201);

    const resourceRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseId,
        title: 'Private Resource A',
        fileName: 'private_a.pdf',
        fileType: 'application/pdf',
        localUri: 'file:///local/private_a.pdf',
      });
    expect(resourceRes.status).toBe(201);

    // Admin reassigns course from Student A to Student B
    const reassignRes = await request(app)
      .put(`/api/admin/courses/${courseId}`)
      .set('Authorization', `Bearer ${adminTokens.accessToken}`)
      .send({
        userId: studentB.user.id,
        courseName: 'Student B Renamed Course',
      });
    expect(reassignRes.status).toBe(200);
    expect(reassignRes.body.data.userId).toBe(studentB.user.id);

    // Course and assignment belong to Student B; Student A cannot access them
    const bCourse = await request(app)
      .get(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bCourse.status).toBe(200);

    const aCourse = await request(app)
      .get(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(aCourse.status).toBe(403);

    const bAssignment = await request(app)
      .get(`/api/assignments/${assignmentRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bAssignment.status).toBe(200);
    expect(bAssignment.body.data.userId).toBe(studentB.user.id);

    // Student A's private records must have courseId=null and expose NO Student B course info
    const aNotes = await request(app)
      .get(`/api/notes/${noteRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(aNotes.status).toBe(200);
    expect(aNotes.body.data.courseId).toBeNull();
    expect(aNotes.body.data.course).toBeNull();

    const aSchedules = await request(app)
      .get(`/api/schedules/${scheduleRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(aSchedules.status).toBe(200);
    expect(aSchedules.body.data.courseId).toBeNull();
    expect(aSchedules.body.data.course).toBeNull();

    const aResources = await request(app)
      .get(`/api/resources/${resourceRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(aResources.status).toBe(200);
    expect(aResources.body.data.courseId).toBeNull();
    expect(aResources.body.data.course).toBeNull();
  });

  test('supports dotted and plus-addressed admin login and student email updates without stripping', async () => {
    const { user: dotAdmin, password: dotPassword } = await createAdminUser({
      email: 'admin.ops+pam@gmail.com',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: '  ADMIN.OPS+PAM@Gmail.com ',
      password: dotPassword,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe(dotAdmin.email);

    const updRes = await request(app)
      .put(`/api/admin/students/${studentA.user.id}`)
      .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
      .send({ email: 'Alice.Smith+UMY@Gmail.com' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.email).toBe('alice.smith+umy@gmail.com');

    // Invalid non-string admin payload rejected with 400
    const badStatus = await request(app)
      .patch(`/api/admin/students/${studentA.user.id}/status`)
      .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
      .send({ accountStatus: true });
    expect(badStatus.status).toBe(400);
  });
});
