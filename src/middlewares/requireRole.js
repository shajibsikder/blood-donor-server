// Use after verifyJWT: requireRole('admin') or requireRole('admin', 'volunteer').
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.dbUser) {
      return res.status(401).json({ message: 'Unauthorized: please log in.' });
    }
    if (!roles.includes(req.dbUser.role)) {
      return res
        .status(403)
        .json({ message: 'Forbidden: you do not have permission for this action.' });
    }
    next();
  };
}

module.exports = requireRole;
