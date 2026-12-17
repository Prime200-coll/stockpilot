import { HttpError } from './auth.js';

const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// rules: { field: { required, type: 'string'|'number'|'int'|'email', min, max, minLen, maxLen } }
export function validate(rules) {
  return (req, _res, next) => {
    const errors = [];
    const body = req.body || {};
    for (const [field, r] of Object.entries(rules)) {
      const v = body[field];
      const empty = v === undefined || v === null || v === '';
      if (empty) {
        if (r.required) errors.push(`${field} is required`);
        continue;
      }
      if (r.type === 'email' && !isEmail(v)) errors.push(`${field} must be a valid email`);
      if (r.type === 'string') {
        if (typeof v !== 'string') errors.push(`${field} must be text`);
        else {
          if (r.minLen && v.trim().length < r.minLen) errors.push(`${field} must be at least ${r.minLen} characters`);
          if (r.maxLen && v.length > r.maxLen) errors.push(`${field} must be at most ${r.maxLen} characters`);
        }
      }
      if (r.type === 'number' || r.type === 'int') {
        const n = Number(v);
        if (!Number.isFinite(n)) errors.push(`${field} must be a number`);
        else {
          if (r.type === 'int' && !Number.isInteger(n)) errors.push(`${field} must be a whole number`);
          if (r.min !== undefined && n < r.min) errors.push(`${field} must be at least ${r.min}`);
          if (r.max !== undefined && n > r.max) errors.push(`${field} must be at most ${r.max}`);
        }
      }
      if (r.oneOf && !r.oneOf.includes(v)) errors.push(`${field} must be one of: ${r.oneOf.join(', ')}`);
    }
    if (errors.length) return next(new HttpError(400, errors.join('. ')));
    next();
  };
}
