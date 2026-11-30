const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { User, Notice, Group, Attendance } = require('./models');
const { sign, auth } = require('./auth');
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(400).json({ error: e.message }));
const staff = ['faculty', 'admin'];

// ---- Auth ----
router.post('/auth/register', wrap(async (req, res) => {
  const { name, email, password, department } = req.body;
  if (!name || !email || !password) throw new Error('Name, email and password are required');
  const u = await User.create({ name, email, department, password: await bcrypt.hash(password, 10), role: 'student' });
  res.json({ token: sign(u), user: { name: u.name, role: u.role } });
}));

router.post('/auth/login', wrap(async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password))) throw new Error('Wrong email or password');
  res.json({ token: sign(u), user: { name: u.name, role: u.role } });
}));

// ---- Notices ----
router.get('/notices', auth(), wrap(async (req, res) =>
  res.json(await Notice.find().sort('-createdAt').populate('author', 'name'))));
router.post('/notices', auth(...staff), wrap(async (req, res) =>
  res.json(await Notice.create({ title: req.body.title, body: req.body.body, author: req.user.id }))));
router.delete('/notices/:id', auth(...staff), wrap(async (req, res) => {
  await Notice.findByIdAndDelete(req.params.id); res.json({ ok: true });
}));

// ---- Study groups ----
router.get('/groups', auth(), wrap(async (req, res) =>
  res.json(await Group.find().sort('-createdAt').populate('posts.author', 'name'))));
router.post('/groups', auth(), wrap(async (req, res) =>
  res.json(await Group.create({ name: req.body.name, subject: req.body.subject, owner: req.user.id, members: [req.user.id] }))));
router.post('/groups/:id/join', auth(), wrap(async (req, res) => {
  await Group.findByIdAndUpdate(req.params.id, { $addToSet: { members: req.user.id } }); res.json({ ok: true });
}));
router.post('/groups/:id/posts', auth(), wrap(async (req, res) => {
  const g = await Group.findById(req.params.id);
  if (!g.members.some((m) => String(m) === req.user.id)) throw new Error('Join the group to post');
  g.posts.push({ author: req.user.id, text: req.body.text }); await g.save();
  req.app.get('io').emit('group:update'); res.json({ ok: true });
}));

// ---- Attendance ----
router.get('/students', auth(...staff), wrap(async (req, res) =>
  res.json(await User.find({ role: 'student' }).select('name department'))));
router.post('/attendance', auth(...staff), wrap(async (req, res) => {
  const { subject, date, records } = req.body;
  if (!subject || !date) throw new Error('Subject and date are required');
  await Attendance.bulkWrite(records.map((r) => ({ updateOne: {
    filter: { subject, date, student: r.student }, update: { $set: { present: r.present } }, upsert: true } })));
  res.json({ ok: true });
}));
router.get('/attendance/me', auth('student'), wrap(async (req, res) => {
  const rows = await Attendance.find({ student: req.user.id });
  const by = {};
  rows.forEach((r) => { by[r.subject] ??= { subject: r.subject, total: 0, present: 0 }; by[r.subject].total++; if (r.present) by[r.subject].present++; });
  res.json(Object.values(by));
}));

// ---- Admin ----
router.get('/stats', auth('admin'), wrap(async (req, res) => res.json({
  students: await User.countDocuments({ role: 'student' }),
  faculty: await User.countDocuments({ role: 'faculty' }),
  notices: await Notice.countDocuments(),
  groups: await Group.countDocuments(),
})));

router.use(require('./routes2'));
module.exports = router;
