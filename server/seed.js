require('dotenv').config();
const mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const { User, Notice } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Notice.deleteMany()]);
  const password = await bcrypt.hash('pass123', 10);
  const [admin] = await User.create([
    { name: 'Admin', email: 'admin@cc.edu', role: 'admin', password },
    { name: 'Dr. Mehta', email: 'faculty@cc.edu', role: 'faculty', department: 'IT', password },
    { name: 'Asha Verma', email: 'asha@cc.edu', department: 'IT', password },
    { name: 'Rohan Singh', email: 'rohan@cc.edu', department: 'IT', password },
    { name: 'Priya Nair', email: 'priya@cc.edu', department: 'IT', password },
  ]);
  await Notice.create({
    title: 'Welcome to Campus Connect',
    body: 'Check notices, join study groups and track attendance here.',
    author: admin._id,
  });
  console.log('Seeded. Login with admin@cc.edu / faculty@cc.edu / asha@cc.edu, password: pass123');
  process.exit();
})();
