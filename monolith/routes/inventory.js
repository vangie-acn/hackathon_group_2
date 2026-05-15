var Inventory = require('../models/Inventory');
var auth = require('../middleware/auth');

module.exports = function(app) {
  app.get('/inventory/:productId', auth.required, function(req, res) {
    Inventory.findOne({ productId: req.params.productId }, function(err, inv) {
      if (err) return res.send(500, err.message);
      if (!inv) return res.send(404, 'not found');
      res.send(200, {
        productId: inv.productId,
        name: inv.name,
        stock: inv.stock,
        reserved: inv.reserved,
        available: inv.stock - inv.reserved,
        reorderThreshold: inv.reorderThreshold,
        price: inv.price
      });
    });
  });

  app.post('/inventory', auth.required, function(req, res) {
    var inv = new Inventory(req.body);
    inv.save(function(err, saved) {
      if (err) return res.send(500, err.message);
      res.send(201, saved);
    });
  });

  app.post('/inventory/:productId/adjust', auth.required, function(req, res) {
    Inventory.findOne({ productId: req.params.productId }, function(err, inv) {
      if (err) return res.send(500, err.message);
      if (!inv) return res.send(404, 'not found');
      inv.stock += (req.body.delta || 0);
      inv.save(function(err, saved) {
        if (err) return res.send(500, err.message);
        res.send(200, saved);
      });
    });
  });
};
