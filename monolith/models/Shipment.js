var mongoose = require('mongoose');
// CIRCULAR: Shipment <-> Order. Order's pre-save touches Shipment; we touch Order back.
var Order = require('./Order');

var ShipmentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  carrier: String,
  trackingNumber: String,
  status: { type: String, default: 'assigned' },
  history: [{ status: String, at: Date }],
  expectedDeliveryAt: Date,
  createdAt: { type: Date, default: Date.now }
});

// Buried business logic:
//  - assign tracking number on insert
//  - on status change, append history
//  - on delivered, flip the order to delivered (which fires Order pre-save again...)
ShipmentSchema.pre('save', function(next) {
  var ship = this;
  var OrderModel = require('./Order');

  if (ship.isNew) {
    ship.trackingNumber = ship.trackingNumber || ('NW' + Math.floor(Math.random() * 1e10));
    ship.history = [{ status: 'assigned', at: new Date() }];
    return next();
  }

  if (ship.isModified('status')) {
    ship.history.push({ status: ship.status, at: new Date() });
    if (ship.status === 'delivered') {
      OrderModel.findById(ship.orderId, function(err, order) {
        if (err) return next(err);
        if (!order) return next();
        order.status = 'delivered';
        order.save(function(err) {
          if (err) return next(err);
          next();
        });
      });
      return;
    }
  }
  next();
});

module.exports = mongoose.model('Shipment', ShipmentSchema);
