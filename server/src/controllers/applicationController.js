const mongoose = require('mongoose');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const SORTS = {
  newest: { appliedDate: -1, _id: -1 },
  oldest: { appliedDate: 1, _id: 1 },
  company: { company: 1, _id: 1 },
};

// Every query is scoped to req.user so users can never touch each other's data.
const findOwned = async (req) => {
  const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!app) throw new AppError('Application not found', 404);
  return app;
};

exports.list = asyncHandler(async (req, res) => {
  const { status, q, sort = 'newest', followUp, page, limit } = req.validatedQuery;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ company: rx }, { role: rx }];
  }
  if (followUp === 'due') {
    // Follow-ups due: followUpDate today or earlier, and only active statuses.
    filter.followUpDate = { $lte: startOfToday() };
    filter.status = { $in: ['applied', 'interview'] };
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

exports.create = asyncHandler(async (req, res) => {
  const app = await Application.create({ ...req.body, user: req.user._id });
  res.status(201).json({ success: true, data: app });
});

exports.getOne = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await findOwned(req) });
});

exports.update = asyncHandler(async (req, res) => {
  const app = await findOwned(req);
  app.set(req.body);
  await app.save(); // runs schema validators
  res.json({ success: true, data: app });
});

exports.remove = asyncHandler(async (req, res) => {
  const app = await findOwned(req);
  await app.deleteOne();
  res.json({ success: true, message: 'Application deleted' });
});

// Counts per status, via an aggregation pipeline.
exports.stats = asyncHandler(async (req, res) => {
  const rows = await Application.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user._id) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(Application.STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => {
    byStatus[r._id] = r.count;
  });
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  res.json({ success: true, data: { total, byStatus } });
});
