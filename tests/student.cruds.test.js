const request = require('supertest');
const app = require('../src/app');
const {
  resetTestDatabase,
  registerStudent,
  closeTestDatabase,
} = require('./helpers/testDb');

let studentA;
let studentB;

beforeEach(async () => {
  await resetTestDatabase();
  studentA = await registerStudent(request, app, {
    name: 'Student A',
    email: 'student.a@studymate.local',
    password: 'Password123',
  });
  studentB = await registerStudent(request, app, {
    name: 'Student B',
    email: 'student.b@studymate.local',
    password: 'Password123',
  });
});

afterAll(async () => {
  await closeTestDatabase();
});

describe('Student CRUDS Modules, Search, Ownership & Dashboard', () => {
  test('Courses CRUDS + search + linked assignment delete safeguard (409 then force=true)', async () => {
    const createRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Mobile Application Development',
        courseCode: 'PAM2026',
        lecturer: 'Haris, S.T., M.Eng.',
        semester: 'Semester 5',
        description: 'Kotlin and Jetpack Compose',
      });
    expect(createRes.status).toBe(201);
    const courseId = createRes.body.data.id;

    // Student B cannot read/update/delete Student A's course
    const bGet = await request(app)
      .get(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bGet.status).toBe(403);

    const bPut = await request(app)
      .put(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`)
      .send({ courseName: 'Hijacked' });
    expect(bPut.status).toBe(403);

    const bDel = await request(app)
      .delete(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bDel.status).toBe(403);

    // Search by code / lecturer
    const searchRes = await request(app)
      .get('/api/courses/search?search=Haris')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.meta.total).toBe(1);

    // Update
    const updRes = await request(app)
      .put(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ semester: 'Semester 6' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.semester).toBe('Semester 6');

    // Attach assignment & note to test 409 warning and force deletion
    const assignmentRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Final Project App',
        courseId,
        dueDate: '2027-01-15T23:59:00.000Z',
        status: 'Planned',
      });
    expect(assignmentRes.status).toBe(201);

    const noteRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Compose State Notes',
        content: 'Remember StateFlow and ViewModel lifecycle.',
        courseId,
      });
    expect(noteRes.status).toBe(201);

    const conflictDel = await request(app)
      .delete(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(conflictDel.status).toBe(409);
    expect(conflictDel.body.data.linkedAssignmentsCount).toBe(1);

    const forceDel = await request(app)
      .delete(`/api/courses/${courseId}?force=true`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(forceDel.status).toBe(200);
    expect(forceDel.body.data.deletedAssignmentsCount).toBe(1);

    // Note should remain with courseId = null
    const noteAfter = await request(app)
      .get(`/api/notes/${noteRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(noteAfter.status).toBe(200);
    expect(noteAfter.body.data.courseId).toBeNull();
  });

  test('Assignments CRUDS + search + filtering + cross-student course ownership check', async () => {
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Database Systems',
        courseCode: 'DB301',
        semester: 'Semester 5',
      });
    const courseId = courseRes.body.data.id;

    // Student B cannot create assignment linked to Student A's course
    const crossCreate = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentB.accessToken}`)
      .send({
        title: 'Cross Owner Task',
        courseId,
        dueDate: '2027-01-20T10:00:00.000Z',
      });
    expect(crossCreate.status).toBe(403);

    const a1 = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'ER Diagram Draft',
        description: 'Normalize all seven entities',
        courseId,
        dueDate: '2027-01-10T12:00:00.000Z',
        status: 'Planned',
      });
    expect(a1.status).toBe(201);

    const a2 = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'SQL Migration Lab',
        description: 'Write Sequelize migrations',
        courseId,
        dueDate: '2027-02-01T12:00:00.000Z',
        status: 'Completed',
      });
    expect(a2.status).toBe(201);

    // Search + status filter + date filter
    const searchRes = await request(app)
      .get('/api/assignments/search?search=seven')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    const statusRes = await request(app)
      .get('/api/assignments?status=Completed')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data).toHaveLength(1);

    const dateRes = await request(app)
      .get('/api/assignments?dueFrom=2027-01-15T00:00:00.000Z&dueTo=2027-02-10T00:00:00.000Z')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(dateRes.status).toBe(200);
    expect(dateRes.body.data).toHaveLength(1);

    // Update & ownership check
    const bGet = await request(app)
      .get(`/api/assignments/${a1.body.data.id}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bGet.status).toBe(403);

    const updRes = await request(app)
      .put(`/api/assignments/${a1.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ status: 'In Progress' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.status).toBe('In Progress');

    const delRes = await request(app)
      .delete(`/api/assignments/${a2.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(delRes.status).toBe(200);
  });

  test('Study Notes CRUDS + search + optional course unlink + ownership', async () => {
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Software Engineering',
        courseCode: 'SE201',
        semester: 'Semester 5',
      });
    const courseId = courseRes.body.data.id;

    const noteRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'SRS Requirements Summary',
        content: 'MVVM separation and offline sync strategy.',
        courseId,
      });
    expect(noteRes.status).toBe(201);
    const noteId = noteRes.body.data.id;

    // Ownership
    const bRes = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bRes.status).toBe(403);

    // Search content
    const searchRes = await request(app)
      .get('/api/notes/search?search=offline')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    // Unlink course
    const unlinkRes = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ title: 'Updated Note', courseId: null });
    expect(unlinkRes.status).toBe(200);
    expect(unlinkRes.body.data.courseId).toBeNull();

    const delRes = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(delRes.status).toBe(200);
  });

  test('Study Schedules CRUDS + chronological ordering + duration validation + course search', async () => {
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Operating Systems',
        courseCode: 'OS202',
        semester: 'Semester 5',
      });
    const courseId = courseRes.body.data.id;

    // Duration <= 0 must return 400
    const badDur = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Invalid Session',
        sessionDate: '2027-01-12',
        startTime: '14:00',
        duration: 0,
      });
    expect(badDur.status).toBe(400);

    const sLate = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Later Review',
        sessionDate: '2027-01-20',
        startTime: '19:00',
        duration: 90,
        courseId,
      });
    expect(sLate.status).toBe(201);

    const sEarly = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Morning Study',
        sessionDate: '2027-01-15',
        startTime: '08:30',
        duration: 60,
      });
    expect(sEarly.status).toBe(201);

    // Verify chronological order
    const listRes = await request(app)
      .get('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.map((s) => s.title)).toEqual(['Morning Study', 'Later Review']);

    // Search by linked course name
    const courseSearch = await request(app)
      .get('/api/schedules/search?search=Operating')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(courseSearch.status).toBe(200);
    expect(courseSearch.body.data).toHaveLength(1);
    expect(courseSearch.body.data[0].title).toBe('Later Review');

    // Ownership
    const bGet = await request(app)
      .get(`/api/schedules/${sLate.body.data.id}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bGet.status).toBe(403);

    // Update & Delete
    const updRes = await request(app)
      .put(`/api/schedules/${sEarly.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ status: 'Completed', duration: 75 });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.status).toBe('Completed');

    const delRes = await request(app)
      .delete(`/api/schedules/${sEarly.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(delRes.status).toBe(200);
  });

  test('Academic Resources CRUDS + search + ownership + Student Dashboard summary', async () => {
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Computer Networks',
        courseCode: 'CN305',
        semester: 'Semester 5',
      });
    const courseId = courseRes.body.data.id;

    const createRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'TCP/IP Lecture Slides',
        description: 'Chapter 4 slides',
        fileName: 'ch4_tcpip.pdf',
        fileType: 'application/pdf',
        localUri: 'file:///data/user/0/com.ilyas.studymate/files/ch4_tcpip.pdf',
        courseId,
      });
    expect(createRes.status).toBe(201);
    const resourceId = createRes.body.data.id;

    const bDel = await request(app)
      .delete(`/api/resources/${resourceId}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bDel.status).toBe(403);

    const searchRes = await request(app)
      .get('/api/resources/search?search=pdf')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    const updRes = await request(app)
      .put(`/api/resources/${resourceId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ title: 'TCP/IP Updated Slides', description: 'Revised PDF' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.title).toBe('TCP/IP Updated Slides');

    // Add assignment + schedule + note to check dashboard summary
    await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Wireshark Lab',
        courseId,
        dueDate: '2027-01-25T12:00:00.000Z',
        status: 'Planned',
      });
    await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'CN Study Block',
        sessionDate: '2027-01-22',
        startTime: '16:00',
        duration: 45,
        courseId,
      });

    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.coursesCount).toBe(1);
    expect(dashRes.body.data.summary.assignmentsCount).toBe(1);
    expect(dashRes.body.data.summary.resourcesCount).toBe(1);
    expect(dashRes.body.data.summary.schedulesCount).toBe(1);
    expect(dashRes.body.data.upcomingAssignments).toHaveLength(1);
    expect(dashRes.body.data.upcomingSchedules).toHaveLength(1);

    const delRes = await request(app)
      .delete(`/api/resources/${resourceId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(delRes.status).toBe(200);
  });

  test('Course deletion handles missing (404), cross-student (403), conflict (409), and force=true safely', async () => {
    const missingDel = await request(app)
      .delete('/api/courses/999999')
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(missingDel.status).toBe(404);

    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Safe Delete Course',
        courseCode: 'SD101',
        semester: 'Semester 5',
      });
    const courseId = courseRes.body.data.id;

    const assignRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Protected Assignment',
        courseId,
        dueDate: '2027-02-15T12:00:00.000Z',
      });
    const scheduleRes = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Linked Schedule',
        sessionDate: '2027-02-10',
        startTime: '09:00',
        duration: 60,
        courseId,
      });
    const resourceRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        title: 'Linked PDF',
        fileName: 'linked.pdf',
        fileType: 'application/pdf',
        localUri: 'file:///local/linked.pdf',
        courseId,
      });

    // Student B cannot delete or force-delete Student A's course
    const bForceDel = await request(app)
      .delete(`/api/courses/${courseId}?force=true`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);
    expect(bForceDel.status).toBe(403);

    // Conflict 409 leaves both course and assignment intact
    const conflictRes = await request(app)
      .delete(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.data.linkedAssignmentsCount).toBe(1);

    const stillThere = await request(app)
      .get(`/api/assignments/${assignRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(stillThere.status).toBe(200);

    // Force delete removes course + linked assignment and unlinks schedule/resource
    const forceRes = await request(app)
      .delete(`/api/courses/${courseId}?force=true`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(forceRes.status).toBe(200);
    expect(forceRes.body.data.deletedAssignmentsCount).toBe(1);

    const schedAfter = await request(app)
      .get(`/api/schedules/${scheduleRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(schedAfter.status).toBe(200);
    expect(schedAfter.body.data.courseId).toBeNull();

    const resAfter = await request(app)
      .get(`/api/resources/${resourceRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentA.accessToken}`);
    expect(resAfter.status).toBe(200);
    expect(resAfter.body.data.courseId).toBeNull();
  });

  test('rejects non-string JSON field types across all five student CRUDS modules with 400', async () => {
    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({
        courseName: 'Validation Course',
        courseCode: 'VC101',
        semester: 'Semester 5',
      });
    const courseId = courseRes.body.data.id;

    const badCourse = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ courseName: 12345, courseCode: true, semester: ['S5'], lecturer: {} });
    expect(badCourse.status).toBe(400);

    const badAssignment = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ title: false, courseId, dueDate: 20270101, description: ['bad'] });
    expect(badAssignment.status).toBe(400);

    const badNote = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ title: { text: 'obj' }, content: 999 });
    expect(badNote.status).toBe(400);

    const badSchedule = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ title: ['Session'], sessionDate: 20270110, startTime: true, duration: 60 });
    expect(badSchedule.status).toBe(400);

    const badResource = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ title: 111, fileName: true, fileType: ['pdf'], localUri: { path: 'x' } });
    expect(badResource.status).toBe(400);
  });
});
