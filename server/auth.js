const jwt = require('jsonwebtoken');

exports.sign = (u) => jwt.sign(
  { id: u._id, role: u.role, name: u.name },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

exports.auth = (...roles) => (req, res, next) => {
  try {
    const t = (req.headers.authorization || '').replace('Bearer ', '');
    req.user = jwt.verify(t, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Please log in again' });
  }
  if (roles.length && !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'You do not have access to this' });
  }
  next();
};
