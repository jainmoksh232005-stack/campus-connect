require('dotenv').config();
const express = require('express'), cors = require('cors'), mongoose = require('mongoose'), http = require('http');
const { Server } = require('socket.io');

const app = express(), server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('io', io);
app.use(cors(), express.json());
app.use('/uploads', express.static('uploads'));
app.use('/api', require('./routes'));

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => server.listen(port, () => console.log('API running on port', port)))
  .catch((e) => console.error('MongoDB connection failed:', e.message));
