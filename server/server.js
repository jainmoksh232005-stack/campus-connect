require('dotenv').config();
const express = require('express'), cors = require('cors'), mongoose = require('mongoose'), http = require('http');
const path = require('path'), fs = require('fs'), bcrypt = require('bcryptjs');
const { Server } = require('socket.io');
const { User, Notice } = require('./models');

const app = express(), server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('io', io);
app.use(cors(), express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api', require('./routes'));

const clientDist = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

async function ensureDemoData() {
  if ((await User.countDocuments()) > 0) return;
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
}

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    await ensureDemoData();
    server.listen(port, () => console.log('API running on port', port));
  })
  .catch((e) => console.error('MongoDB connection failed:', e.message));
