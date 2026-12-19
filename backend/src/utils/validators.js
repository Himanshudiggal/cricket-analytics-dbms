import Joi from 'joi';

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(128).required(),
}).required();

export const upsertBattingSchema = Joi.object({
  match_id: Joi.number().integer().positive().required(),
  player_id: Joi.number().integer().positive().required(),
  runs: Joi.number().integer().min(0).required(),
  balls: Joi.number().integer().min(0).required(),
  fours: Joi.number().integer().min(0).default(0),
  sixes: Joi.number().integer().min(0).default(0),
  dismissal: Joi.string().max(64).allow(null, ''),
  batting_position: Joi.number().integer().min(1).max(11),
}).required();
