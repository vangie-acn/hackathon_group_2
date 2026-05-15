// CIRCULAR: orders.js <-> shipping.js (top-level require both ways)
var Order = require('../models/Order');
var Customer = require('../models/Customer');
var Inventory = require('../models/Inventory');
var Shipment = require('../models/Shipment');
var orderManager = require('../orderManager');
var auth = require('../middleware/auth');
var shipping = require('./shipping');

module.exports = function(app) {

  // The notorious 6-deep create-order handler. Do not look directly at it.
  app.post('/orders', auth.required, function(req, res) {
    Customer.findById(req.body.customerId, function(err, customer) {                              // 1
      if (err) return res.send(500, err.message);
      if (!customer) return res.send(404, 'no customer');
      if (customer.flagged) return res.send(403, 'customer flagged');
      Inventory.findOne({ productId: req.body.productId }, function(err, inv) {                   // 2
        if (err) return res.send(500, err.message);
        if (!inv) return res.send(404, 'no product');
        if ((inv.stock - inv.reserved) < req.body.quantity) {
          return res.send(409, 'insufficient stock');
        }
        inv.reserved += req.body.quantity;
        inv.save(function(err) {                                                                  // 3
          if (err) return res.send(500, err.message);
          var order = new Order({
            customerId: customer._id,
            createdBy: req.user && req.user._id,
            lineItems: [{
              productId: inv.productId,
              name: inv.name,
              quantity: req.body.quantity,
              unitPrice: inv.price
            }]
          });
          order.save(function(err, savedOrder) {                                                  // 4
            if (err) return res.send(500, err.message);
            Shipment.create({
              orderId: savedOrder._id,
              carrier: req.body.carrier || 'UPS',
              expectedDeliveryAt: new Date(Date.now() + 5 * 24 * 3600 * 1000)
            }, function(err, ship) {                                                              // 5
              if (err) return res.send(500, err.message);
              customer.orders.push(savedOrder._id);
              customer.save(function(err) {                                                       // 6
                if (err) return res.send(500, err.message);
                res.send(201, { order: savedOrder, shipment: ship });
              });
            });
          });
        });
      });
    });
  });

  app.get('/orders/:id', auth.required, function(req, res) {
    Order.findById(req.params.id, function(err, order) {
      if (err) return res.send(500, err.message);
      if (!order) return res.send(404, 'not found');
      res.send(200, order);
    });
  });

  app.patch('/orders/:id', auth.required, function(req, res) {
    Order.findById(req.params.id, function(err, order) {
      if (err) return res.send(500, err.message);
      if (!order) return res.send(404, 'not found');
      if (order.status !== 'pending') return res.send(409, 'cannot edit ' + order.status + ' order');
      if (req.body.lineItems) order.lineItems = req.body.lineItems;
      order.save(function(err, saved) {
        if (err) return res.send(500, err.message);
        res.send(200, saved);
      });
    });
  });

  app.post('/orders/:id/cancel', auth.required, function(req, res) {
    orderManager.cancelOrder(req.params.id, function(err, order) {
      if (err) return res.send(500, err.message);
      res.send(200, order);
    });
  });

  // calls into the (circularly-required) shipping module
  app.get('/orders/:id/tracking', auth.required, function(req, res) {
    var shippingLazy = require('./shipping');
    shippingLazy.getTrackingForOrder(req.params.id, function(err, info) {
      if (err) return res.send(500, err.message);
      res.send(200, info);
    });
  });
};

// Exported for shipping.js to call back into when status flips to in_transit.
// Required by shipping.js via the circular require at the top of that file.
module.exports.markShipped = function(orderId, cb) {
  Order.findById(orderId, function(err, order) {
    if (err) return cb(err);
    if (!order) return cb(new Error('order not found'));
    order.status = 'shipped';
    order.save(cb);
  });
};
