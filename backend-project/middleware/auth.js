const isAuthenticated = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Unauthorized. Please login.' });
  }
  next();
};

const isAdmin = (req, res, next) => {
  if (!req.session.user || req.session.user.Role !== 'Admin') {
    return res.status(403).json({ message: 'Forbidden. Admin access required.' });
  }
  next();
};

const canModify = (req, res, next) => {
  if (!req.session.user || (req.session.user.Role !== 'Admin' && req.session.user.Role !== 'Employee')) {
    return res.status(403).json({ message: 'Forbidden. Insufficient permissions.' });
  }
  next();
};

module.exports = { isAuthenticated, isAdmin, canModify };
