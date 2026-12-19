const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { connect, clear, disconnect, registerUser } = require('./helpers');

const api = request(app);

beforeAll(connect);
afterEach(clear);
afterAll(disconnect);

describe('POST /api/auth/register', () => {
  it('creates a user, returns a token and never exposes the password', async () => {
    const { res } = await registerUser(api);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user.password).toBeUndefined();
  });

  it('stores a hashed password, not plain text', async () => {
    await registerUser(api);
    const user = await User.findOne({ email: 'test@example.com' }).select('+password');
    expect(user.password).not.toBe('password123');
    expect(user.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects invalid input with field details', async () => {
    const res = await api.post('/api/auth/register').send({ name: 'A', email: 'nope', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password'])
    );
  });

  it('rejects duplicate emails with 409', async () => {
    await registerUser(api);
    const { res } = await registerUser(api);
    expect(res.status).toBe(409);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => registerUser(api));

  it('logs in with correct credentials', async () => {
    const res = await api.post('/api/auth/login').send({ email: 'test@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('returns 401 for a wrong password', async () => {
    const res = await api.post('/api/auth/login').send({ email: 'test@example.com', password: 'wrongpass1' });
    expect(res.status).toBe(401);
  });

  it('returns 401 for an unknown email', async () => {
    const res = await api.post('/api/auth/login').send({ email: 'x@example.com', password: 'password123' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('requires a token', async () => {
    expect((await api.get('/api/auth/me')).status).toBe(401);
  });

  it('rejects a garbage token', async () => {
    const res = await api.get('/api/auth/me').set('Authorization', 'Bearer not.a.token');
    expect(res.status).toBe(401);
  });

  it('returns the current user', async () => {
    const { token } = await registerUser(api);
    const res = await api.get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Test User');
  });
});
