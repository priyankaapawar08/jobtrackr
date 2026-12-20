const Joi = require('joi');
const { STATUSES } = require('../models/Application');

const register = Joi.object({
  name: Joi.string().trim().min(2).max(60).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(8).max(72).required(),
});

const login = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const applicationFields = {
  company: Joi.string().trim().max(100),
  role: Joi.string().trim().max(100),
  status: Joi.string().valid(...STATUSES),
  location: Joi.string().trim().max(100).allow(''),
  jobUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).max(500).allow(''),
  appliedDate: Joi.date().iso(),
  followUpDate: Joi.date().iso().allow(null, ''),
  notes: Joi.string().trim().max(2000).allow(''),
};

const createApplication = Joi.object({
  ...applicationFields,
  company: applicationFields.company.required(),
  role: applicationFields.role.required(),
});

// PATCH-style update: every field optional, but at least one required.
const updateApplication = Joi.object(applicationFields).min(1);

const listQuery = Joi.object({
  status: Joi.string().valid(...STATUSES),
  q: Joi.string().trim().max(100),
  sort: Joi.string().valid('newest', 'oldest', 'company'),
  followUp: Joi.string().valid('due'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = { register, login, createApplication, updateApplication, listQuery };
