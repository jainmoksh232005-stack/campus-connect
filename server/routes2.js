const router = require('express').Router();
const bcrypt = require('bcryptjs'), multer = require('multer'), fs = require('fs');
const { User, Attendance, Event, Slot, Resource, StaffAttendance } = require('./models');
const { auth } = require('./auth');
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(400).json({ error: e.message }));
const staff = ['faculty', 'admin'];

fs.mkdirSync('uploads', { recursive: true });
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 }, storage: multer.diskStorage({
  destination: 'uploads', filename: (r, f, cb) => cb(null, Date.now() + '-' + f.originalname.replace(/[^\w.-]/g, '_')) }) });

// groups rows by key and returns present/total/percentage
const tally = (rows, keyFn, nameFn) => {
  const m = {};
  rows.forEach((r) => { const k = String(keyFn(r)); m[k] ??= { name: nameFn(r), total: 0, present: 0 }; m[k].total++; if (r.present) m[k].present++; });
  return Object.values(m).map((x) => ({ ...x, pct: Math.round((x.present / x.total) * 100) }));
};
const studentRows = async () => (await Attendance.find().populate('student', 'name')).filter((r) => r.student);
const staffRows = async () => (await StaffAttendance.find().populate('staff', 'name')).filter((r) => r.staff);

// ---- Attendance reports ----
router.get('/attendance/summary', auth(...staff), wrap(async (req, res) =>
  res.json(tally(await studentRows(), (r) => r.student._id, (r) => r.student.name))));
router.post('/staff-attendance', auth('admin'), wrap(async (req, res) => {
  const { date, records } = req.body;
  if (!date) throw new Error('Date is required');
  await StaffAttendance.bulkWrite(records.map((r) => ({ updateOne: {
    filter: { staff: r.staff, date }, update: { $set: { present: r.present } }, upsert: true } })));
  res.json({ ok: true });
}));
router.get('/staff-attendance/me', auth('faculty'), wrap(async (req, res) => {
  const rows = await StaffAttendance.find({ staff: req.user.id });
  const present = rows.filter((r) => r.present).length;
  res.json({ total: rows.length, present, pct: rows.length ? Math.round((present / rows.length) * 100) : 0 });
}));
router.get('/staff-attendance/summary', auth('admin'), wrap(async (req, res) =>
  res.json(tally(await staffRows(), (r) => r.staff._id, (r) => r.staff.name))));

// ---- Analytics ----
router.get('/analytics', auth('admin'), wrap(async (req, res) => {
  const rows = await studentRows();
  res.json({
    subjects: tally(rows, (r) => r.subject, (r) => r.subject),
    students: tally(rows, (r) => r.student._id, (r) => r.student.name),
    staff: tally(await staffRows(), (r) => r.staff._id, (r) => r.staff.name),
  });
}));

// ---- User management ----
router.get('/users', auth('admin'), wrap(async (req, res) => res.json(await User.find().select('name email role department').sort('role name'))));
router.post('/users', auth('admin'), wrap(async (req, res) => {
  const { name, email, password, role, department } = req.body;
  if (!name || !email || !password) throw new Error('Name, email and password are required');
  await User.create({ name, email, role, department, password: await bcrypt.hash(password, 10) }); res.json({ ok: true });
}));
router.delete('/users/:id', auth('admin'), wrap(async (req, res) => {
  if (req.params.id === req.user.id) throw new Error('You cannot delete your own account');
  await User.findByIdAndDelete(req.params.id); res.json({ ok: true });
}));

// ---- Events ----
router.get('/events', auth(), wrap(async (req, res) => res.json(await Event.find().sort('date'))));
router.post('/events', auth(...staff), wrap(async (req, res) => {
  const { title, date, venue, description } = req.body; res.json(await Event.create({ title, date, venue, description }));
}));
router.post('/events/:id/register', auth(), wrap(async (req, res) => {
  const e = await Event.findById(req.params.id), id = req.user.id;
  e.attendees = e.attendees.some((a) => String(a) === id) ? e.attendees.filter((a) => String(a) !== id) : [...e.attendees, id];
  await e.save(); res.json({ ok: true });
}));
router.delete('/events/:id', auth(...staff), wrap(async (req, res) => { await Event.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));

// ---- Timetable ----
router.get('/timetable', auth(), wrap(async (req, res) => res.json(await Slot.find().sort('time'))));
router.post('/timetable', auth(...staff), wrap(async (req, res) => res.json(await Slot.create(req.body))));
router.delete('/timetable/:id', auth(...staff), wrap(async (req, res) => { await Slot.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));

// ---- Resources (file sharing) ----
router.get('/resources', auth(), wrap(async (req, res) => res.json(await Resource.find().sort('-createdAt').populate('uploader', 'name'))));
router.post('/resources', auth(), upload.single('file'), wrap(async (req, res) => {
  if (!req.file) throw new Error('Choose a file to upload');
  res.json(await Resource.create({ title: req.body.title || req.file.originalname, subject: req.body.subject, file: req.file.filename, uploader: req.user.id }));
}));
router.delete('/resources/:id', auth(...staff), wrap(async (req, res) => { await Resource.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));

module.exports = router;
