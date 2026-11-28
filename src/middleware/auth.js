// Reads "Authorization: Bearer <token>" and attaches the logged-in user to req.user.
export function authenticate(sessions) {
  return (req, res, next) => {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    req.token = token;
    req.user = token ? sessions.findUser(token) : null;
    next();
  };
}

export function requireLogin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in.' });
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed for your role.' });
    next();
  };
}
