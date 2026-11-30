const { Schema, model } = require('mongoose');
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });

exports.User = model('User', new Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String,
  role: { type: String, enum: ['student', 'faculty', 'admin'], default: 'student' },
  department: String,
}, { timestamps: true }));

exports.Notice = model('Notice', new Schema({
  title: String,
  body: String,
  author: ref('User'),
}, { timestamps: true }));

exports.Group = model('Group', new Schema({
  name: String,
  subject: String,
  owner: ref('User'),
  members: [ref('User')],
  posts: [{ author: ref('User'), text: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true }));

const att = new Schema({
  subject: String,
  date: String,
  student: ref('User'),
  present: Boolean,
});
att.index({ subject: 1, date: 1, student: 1 }, { unique: true });
exports.Attendance = model('Attendance', att);

exports.Event = model('Event', new Schema({
  title: String,
  date: String,
  venue: String,
  description: String,
  attendees: [ref('User')],
}, { timestamps: true }));

exports.Slot = model('Slot', new Schema({
  day: String,
  time: String,
  subject: String,
  room: String,
  teacher: String,
}));

exports.Resource = model('Resource', new Schema({
  title: String,
  subject: String,
  file: String,
  uploader: ref('User'),
}, { timestamps: true }));

const sa = new Schema({
  staff: ref('User'),
  date: String,
  present: Boolean,
});
sa.index({ staff: 1, date: 1 }, { unique: true });
exports.StaffAttendance = model('StaffAttendance', sa);
