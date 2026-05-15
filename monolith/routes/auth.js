var User = require('../models/User');

module.exports = function(app) {
  app.post('/auth/register', function(req, res) {
    var user = new User({
      email: req.body.email,
      passwordHash: req.body.password,
      role: req.body.role || 'sales'
    });
    user.save(function(err, saved) {
      if (err) return res.send(500, err.message);
      req.session.userId = saved._id;
      res.send(201, { id: saved._id, email: saved.email });
    });
  });

  app.post('/auth/login', function(req, res) {
    User.findOne({ email: req.body.email }, function(err, user) {
      if (err) return res.send(500, err.message);
      if (!user) return res.send(401, 'invalid');
      user.verifyPassword(req.body.password, function(err, ok) {
        if (err) return res.send(500, err.message);
        if (!ok) return res.send(401, 'invalid');
        req.session.userId = user._id;
        res.send(200, { id: user._id, email: user.email });
      });
    });
  });

  app.post('/auth/logout', function(req, res) {
    if (!req.session) return res.send(204);
    req.session.destroy(function(err) {
      if (err) return res.send(500, err.message);
      res.send(204);
    });
  });
};
