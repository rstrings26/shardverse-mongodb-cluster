const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

// Parses a path/body value into a positive integer, or returns null.
function toPositiveInt(v) {
  if (typeof v === 'string' && !/^\d+$/.test(v.trim())) return null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * Validates a student payload.
 * full=true  -> all fields required (POST)
 * full=false -> only supplied fields are checked (PUT); studentId is not editable.
 * Returns { errors: string[], value: cleanObject }
 */
function validateStudent(body, { full }) {
  const errors = [];
  const value = {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object.'], value };
  }

  if (full) {
    const id = toPositiveInt(body.studentId);
    if (id === null) errors.push('studentId must be a positive integer.');
    else value.studentId = id;
  }

  const has = (k) => body[k] !== undefined;

  if (full || has('name')) {
    if (!isNonEmptyString(body.name)) errors.push('name is required and must be a non-empty string.');
    else value.name = body.name.trim();
  }
  if (full || has('department')) {
    if (!isNonEmptyString(body.department)) errors.push('department is required and must be a non-empty string.');
    else value.department = body.department.trim();
  }
  if (full || has('semester')) {
    const s = body.semester;
    if (typeof s === 'boolean' || s === null || s === '' || !Number.isInteger(Number(s)) || Number(s) < 1 || Number(s) > 8)
      errors.push('semester must be an integer from 1 to 8.');
    else value.semester = Number(s);
  }
  if (full || has('email')) {
    if (!isNonEmptyString(body.email) || !EMAIL_RE.test(body.email.trim()))
      errors.push('email must be a valid email address.');
    else value.email = body.email.trim();
  }
  if (full || has('cgpa')) {
    const c = body.cgpa;
    if (typeof c === 'boolean' || c === null || c === '' || !Number.isFinite(Number(c)) || Number(c) < 0 || Number(c) > 4)
      errors.push('cgpa must be a number from 0.00 to 4.00.');
    else value.cgpa = Number(Number(c).toFixed(2));
  }

  if (!full && Object.keys(value).length === 0 && errors.length === 0)
    errors.push('Provide at least one editable field: name, department, semester, email, cgpa.');

  return { errors, value };
}

module.exports = { validateStudent, toPositiveInt };
