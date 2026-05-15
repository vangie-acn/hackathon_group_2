var Customer = require('../models/Customer');
var auth = require('../middleware/auth');

module.exports = function(app) {
  app.get('/customers', auth.required, function(req, res) {
    Customer.find({}, function(err, customers) {
      if (err) return res.send(500, err.message);
      res.send(200, customers);
    });
  });

  app.get('/customers/:id', auth.required, function(req, res) {
    Customer.findById(req.params.id).populate('orders').exec(function(err, c) {
      if (err) return res.send(500, err.message);
      if (!c) return res.send(404, 'not found');
      res.send(200, c);
    });
  });

  app.post('/customers', auth.required, function(req, res) {
    var c = new Customer(req.body);
    c.save(function(err, saved) {
      if (err) return res.send(500, err.message);
      res.send(201, saved);
    });
  });

  app.patch('/customers/:id', auth.required, function(req, res) {
    Customer.findById(req.params.id, function(err, c) {
      if (err) return res.send(500, err.message);
      if (!c) return res.send(404, 'not found');
      var keys = Object.keys(req.body);
      for (var i = 0; i < keys.length; i++) c[keys[i]] = req.body[keys[i]];
      c.save(function(err, saved) {
        if (err) return res.send(500, err.message);
        res.send(200, saved);
      });
    });
  });
};
