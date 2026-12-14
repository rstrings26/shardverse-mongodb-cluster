const { getCollection } = require('../db');
const { validateStudent, toPositiveInt } = require('../validation');

const PROJECTION = { _id: 0 }; // never leak internal _id

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Wraps async handlers so any thrown error reaches the central error handler.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const parseId = (req, res) => {
  const id = toPositiveInt(req.params.studentId);
  if (id === null) {
    res.status(400).json({ error: 'studentId must be a positive integer.' });
    return null;
  }
  return id;
};

const list = wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = {};
  if (typeof req.query.name === 'string' && req.query.name.trim())
    filter.name = { $regex: escapeRegex(req.query.name.trim()), $options: 'i' };
  if (typeof req.query.department === 'string' && req.query.department.trim())
    filter.department = req.query.department.trim();

  const col = getCollection();
  const [data, total] = await Promise.all([
    col.find(filter, { projection: PROJECTION }).sort({ studentId: 1 })
      .skip((page - 1) * limit).limit(limit).toArray(),
    col.countDocuments(filter)
  ]);
  res.status(200).json({ data, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

// Asks mongos which shard it would read this student from. A single database has no shards.
async function storedOn(studentId) {
  try {
    const plan = await getCollection().find({ studentId }).explain('queryPlanner');
    const names = plan.queryPlanner?.winningPlan?.shards?.map((s) => s.shardName);
    if (!names?.length) return 'Not sharded (single database)';
    return names.map((n) => n.replace(/^shard(\d+)RS$/, 'Shard $1 (shard$1RS)')).join(', ');
  } catch {
    return 'Unknown';
  }
}

const getOne = wrap(async (req, res) => {
  const id = parseId(req, res); if (id === null) return;
  const student = await getCollection().findOne({ studentId: id }, { projection: PROJECTION });
  if (!student) return res.status(404).json({ error: `Student ${id} not found.` });
  res.status(200).json({ ...student, storedOn: await storedOn(id) });
});

const create = wrap(async (req, res) => {
  const { errors, value } = validateStudent(req.body, { full: true });
  if (errors.length) return res.status(400).json({ error: 'Validation failed.', details: errors });

  const col = getCollection();
  // The shard key is hashed, so a unique index on studentId is not possible on a sharded
  // collection; duplicates are rejected here (and via error code 11000 as a fallback).
  if (await col.findOne({ studentId: value.studentId }, { projection: { _id: 1 } }))
    return res.status(409).json({ error: `Student ${value.studentId} already exists.` });

  await col.insertOne({ ...value });
  res.status(201).json(value);
});

const update = wrap(async (req, res) => {
  const id = parseId(req, res); if (id === null) return;
  const { errors, value } = validateStudent(req.body, { full: false });
  if (errors.length) return res.status(400).json({ error: 'Validation failed.', details: errors });

  const result = await getCollection().findOneAndUpdate(
    { studentId: id }, { $set: value },
    { returnDocument: 'after', projection: PROJECTION }
  );
  if (!result) return res.status(404).json({ error: `Student ${id} not found.` });
  res.status(200).json(result);
});

const remove = wrap(async (req, res) => {
  const id = parseId(req, res); if (id === null) return;
  const { deletedCount } = await getCollection().deleteOne({ studentId: id });
  if (!deletedCount) return res.status(404).json({ error: `Student ${id} not found.` });
  res.status(200).json({ message: `Student ${id} deleted.` });
});

module.exports = { list, getOne, create, update, remove };
