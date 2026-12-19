const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';

exports.connect = async () => {
  // Use a real local/CI Mongo if TEST_MONGO_URI is given, otherwise an in-memory one.
  const uri = process.env.TEST_MONGO_URI || (mongod = await MongoMemoryServer.create()).getUri();
  await mongoose.connect(uri);
};

exports.clear = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
};

exports.disconnect = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};

exports.registerUser = async (request, overrides = {}) => {
  const body = { name: 'Test User', email: 'test@example.com', password: 'password123', ...overrides };
  const res = await request.post('/api/auth/register').send(body);
  return { token: res.body.token, res };
};
