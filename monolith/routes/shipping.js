// CIRCULAR: shipping.js <-> orders.js (top-level require both ways)
var Shipment = require('../models/Shipment');
var Order = require('../models/Order');
var orders = require('./orders');
var auth = require('../middleware/auth');

module.exports = function(app) {
  app.get('/shipments/:id', auth.required, function(req, res) {
    Shipment.findById(req.params.id, function(err, s) {
      if (err) return res.send(500, err.message);
      if (!s) return res.send(404, 'not found');
      res.send(200, s);
    });
  });

  app.post('/shipments', auth.required, function(req, res) {
    var ship = new Shipment({
      orderId: req.body.orderId,
      carrier: req.body.carrier || 'UPS',
      expectedDeliveryAt: req.body.expectedDeliveryAt
    });
    ship.save(function(err, saved) {
      if (err) return res.send(500, err.message);
      res.send(201, saved);
    });
  });

  app.patch('/shipments/:id/status', auth.required, function(req, res) {
    Shipment.findById(req.params.id, function(err, ship) {
      if (err) return res.send(500, err.message);
      if (!ship) return res.send(404, 'not found');
      if (ship.status === 'delivered') return res.send(409, 'already delivered');
      ship.status = req.body.status;
      ship.save(function(err, saved) {
        if (err) return res.send(500, err.message);
        // lazy re-require: the top-level `orders` was an empty stub during the cycle
        var ordersLazy = require('./orders');
        if (saved.status === 'in_transit' && ordersLazy.markShipped) {
          ordersLazy.markShipped(saved.orderId, function(err) {
            if (err) return res.send(500, err.message);
            res.send(200, saved);
          });
        } else {
          res.send(200, saved);
        }
      });
    });
  });
};

// Exported for orders.js to call into for tracking lookups.
module.exports.getTrackingForOrder = function(orderId, cb) {
  Shipment.findOne({ orderId: orderId }, function(err, ship) {
    if (err) return cb(err);
    if (!ship) return cb(new Error('no shipment for order'));
    cb(null, {
      trackingNumber: ship.trackingNumber,
      status: ship.status,
      history: ship.history,
      expectedDeliveryAt: ship.expectedDeliveryAt
    });
  });
};
