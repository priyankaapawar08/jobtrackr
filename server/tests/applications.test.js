const request = require('supertest');
const app = require('../src/app');
const { connect, clear, disconnect, registerUser } = require('./helpers');

const api = request(app);
let token;
const auth = () => ({ Authorization: `Bearer ${token}` });

const create = (body) =>
  api.post('/api/applications').set(auth()).send({ company: 'Acme', role: 'SDE Intern', ...body });

// Dates relative to "now" so tests don't break as time passes.
const daysFromNow = (n) => new Date(Date.now() + n * 86400000).toISOString();

beforeAll(connect);
beforeEach(async () => {
  ({ token } = await registerUser(api));
});
afterEach(clear);
afterAll(disconnect);

describe('auth protection', () => {
  it('blocks unauthenticated access', async () => {
    expect((await api.get('/api/applications')).status).toBe(401);
  });
});

describe('create', () => {
  it('creates an application with defaults', async () => {
    const res = await create();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ company: 'Acme', role: 'SDE Intern', status: 'applied' });
  });

  it('accepts an ISO followUpDate', async () => {
    const res = await create({ followUpDate: '2025-08-01' });
    expect(res.status).toBe(201);
    expect(res.body.data.followUpDate).toBeTruthy();
  });

  it('accepts a null followUpDate and an empty followUpDate', async () => {
    const a = await create({ followUpDate: null });
    expect(a.status).toBe(201);
    expect(a.body.data.followUpDate).toBeNull();
    const b = await create({ followUpDate: '' });
    expect(b.status).toBe(201);
    expect(b.body.data.followUpDate).toBeNull();
  });

  it('rejects a non-ISO followUpDate', async () => {
    const res = await create({ followUpDate: 'tomorrow' });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toContain('followUpDate');
  });

  it('validates required fields, status and URL', async () => {
    const res = await api
      .post('/api/applications')
      .set(auth())
      .send({ role: 'x', status: 'flying', jobUrl: 'not-a-url' });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['company', 'status', 'jobUrl'])
    );
  });

  it('ignores a user field sent by the client', async () => {
    const res = await create({ user: '64b000000000000000000000' });
    expect(res.status).toBe(201);
    expect(res.body.data.user).not.toBe('64b000000000000000000000');
  });
});

describe('list, search, filter, paginate', () => {
  beforeEach(async () => {
    await create({ company: 'Google', role: 'Backend Intern', status: 'interview' });
    await create({ company: 'Zomato', role: 'Frontend Intern', status: 'applied' });
    await create({ company: 'Razorpay', role: 'Backend Intern', status: 'applied' });
  });

  it('lists all of the user applications', async () => {
    const res = await api.get('/api/applications').set(auth());
    expect(res.body.data).toHaveLength(3);
    expect(res.body.pagination.total).toBe(3);
  });

  it('filters by status', async () => {
    const res = await api.get('/api/applications?status=applied').set(auth());
    expect(res.body.data).toHaveLength(2);
  });

  it('searches company and role case-insensitively', async () => {
    const res = await api.get('/api/applications?q=backend').set(auth());
    expect(res.body.data.map((a) => a.company).sort()).toEqual(['Google', 'Razorpay']);
  });

  it('treats regex characters in search as plain text', async () => {
    const res = await api.get('/api/applications?q=.*').set(auth());
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('paginates', async () => {
    const res = await api.get('/api/applications?limit=2&page=2').set(auth());
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination).toMatchObject({ page: 2, pages: 2, total: 3 });
  });

  it('filters by followUp due', async () => {
    await create({ followUpDate: daysFromNow(-3), status: 'applied' });   // due
    await create({ followUpDate: daysFromNow(-1), status: 'interview' }); // due
    await create({ followUpDate: daysFromNow(-5), status: 'offer' });     // wrong status
    await create({ followUpDate: daysFromNow(10), status: 'applied' });   // not due yet

    // The 3 applications from beforeEach have no followUpDate, so they are excluded.
    const res = await api.get('/api/applications?followUp=due').set(auth());
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((a) => a.status).sort()).toEqual(['applied', 'interview']);
  });

  it('sorts by company', async () => {
    const res = await api.get('/api/applications?sort=company').set(auth());
    expect(res.body.data.map((a) => a.company)).toEqual(['Google', 'Razorpay', 'Zomato']);
  });

  it('rejects an invalid query value', async () => {
    expect((await api.get('/api/applications?limit=1000').set(auth())).status).toBe(400);
  });
});

describe('get, update, delete', () => {
  it('updates only the supplied fields', async () => {
    const { body } = await create();
    const res = await api.patch(`/api/applications/${body.data._id}`).set(auth()).send({ status: 'offer' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'offer', company: 'Acme' });
  });

  it('rejects an empty update body', async () => {
    const { body } = await create();
    const res = await api.patch(`/api/applications/${body.data._id}`).set(auth()).send({});
    expect(res.status).toBe(400);
  });

  it('accepts a followUpDate in PATCH', async () => {
    const { body } = await create();
    const res = await api
      .patch(`/api/applications/${body.data._id}`)
      .set(auth())
      .send({ followUpDate: '2025-12-01' });
    expect(res.status).toBe(200);
    expect(res.body.data.followUpDate).toBeTruthy();
  });

  it('clears followUpDate to null in PATCH', async () => {
    const { body } = await create({ followUpDate: '2025-12-01' });
    const res = await api
      .patch(`/api/applications/${body.data._id}`)
      .set(auth())
      .send({ followUpDate: null });
    expect(res.status).toBe(200);
    expect(res.body.data.followUpDate).toBeNull();
  });

  it('clears followUpDate to empty in PATCH', async () => {
    const { body } = await create({ followUpDate: '2025-12-01' });
    const res = await api
      .patch(`/api/applications/${body.data._id}`)
      .set(auth())
      .send({ followUpDate: '' });
    expect(res.status).toBe(200);
    expect(res.body.data.followUpDate).toBeNull();
  });

  it('deletes an application', async () => {
    const { body } = await create();
    const id = body.data._id;
    expect((await api.delete(`/api/applications/${id}`).set(auth())).status).toBe(200);
    expect((await api.get(`/api/applications/${id}`).set(auth())).status).toBe(404);
  });

  it('returns 400 for a malformed id and 404 for a missing one', async () => {
    expect((await api.get('/api/applications/abc').set(auth())).status).toBe(400);
    expect((await api.get('/api/applications/64b000000000000000000000').set(auth())).status).toBe(404);
  });
});

describe('ownership isolation', () => {
  it("does not let one user read, edit or delete another user's application", async () => {
    const { body } = await create();
    const id = body.data._id;
    const { token: other } = await registerUser(api, { email: 'other@example.com' });
    const otherAuth = { Authorization: `Bearer ${other}` };

    expect((await api.get(`/api/applications/${id}`).set(otherAuth)).status).toBe(404);
    expect((await api.patch(`/api/applications/${id}`).set(otherAuth).send({ status: 'offer' })).status).toBe(404);
    expect((await api.delete(`/api/applications/${id}`).set(otherAuth)).status).toBe(404);

    const list = await api.get('/api/applications').set(otherAuth);
    expect(list.body.data).toHaveLength(0);
  });
});

describe('GET /stats', () => {
  it('returns counts per status including zeros', async () => {
    await create({ status: 'applied' });
    await create({ status: 'applied' });
    await create({ status: 'offer' });
    const res = await api.get('/api/applications/stats').set(auth());
    expect(res.body.data).toEqual({
      total: 3,
      byStatus: { wishlist: 0, applied: 2, interview: 0, offer: 1, rejected: 0 },
    });
  });
});

describe('errors', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await api.get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await api.post('/api/applications').set(auth()).set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});