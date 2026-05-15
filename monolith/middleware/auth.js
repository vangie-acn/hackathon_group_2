var User = require('../models/User');

exports.populate = function(req, res, next) {
  if (!req.session || !req.session.userId) return next();
  User.findById(req.session.userId, function(err, user) {
    if (err) return next(err);
    req.user = user;
    next();
  });
};

exports.required = function(req, res, next) {
  if (!req.user) return res.send(401, 'auth required');
  next();
};

exports.role = function(role) {
  return function(req, res, next) {
    if (!req.user) return res.send(401, 'auth required');
    if (req.user.role !== role && req.user.role !== 'admin') {
      return res.send(403, 'forbidden');
    }
    next();
  };
};
