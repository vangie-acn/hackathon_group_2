var mongoose = require('mongoose');
// CIRCULAR: Order <-> Inventory, Order <-> Shipment.
// Top-level requires create the load-time cycle. Hook bodies re-require lazily
// to dodge the partial-export bug. Yes, it's fragile. No, nobody has fixed it.
var Inventory = require('./Inventory');
var Shipment = require('./Shipment');
var Customer = require('./Customer');

var OrderSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lineItems: [{
    productId: String,
    name: String,
    quantity: Number,
    unitPrice: Number
  }],
  status: { type: String, default: 'pending' },
  total: { type: Number, default: 0 },
  atRisk: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: Date
});

// Buried business logic galore:
//  - recalculate total
//  - reserve inventory for every line item
//  - bump customer balance
//  - push order id onto customer.orders
// All of this happens during save(), in a chain of nested callbacks.
OrderSchema.pre('save', function(next) {
  var order = this;
  var InventoryModel = require('./Inventory');
  var CustomerModel = require('./Customer');

  var total = 0;
  for (var i = 0; i < order.lineItems.length; i++) {
    total += (order.lineItems[i].quantity || 0) * (order.lineItems[i].unitPrice || 0);
  }
  order.total = total;
  order.updatedAt = new Date();

  if (!order.isNew) return next();

  var idx = 0;
  function reserveNext() {
    if (idx >= order.lineItems.length) {
      CustomerModel.findById(order.customerId, function(err, cust) {
        if (err) return next(err);
        if (!cust) return next(new Error('customer not found'));
        cust.balance += order.total;
        cust.orders.push(order._id);
        cust.save(function(err) {
          if (err) return next(err);
          next();
        });
      });
      return;
    }
    var item = order.lineItems[idx];
    InventoryModel.findOne({ productId: item.productId }, function(err, inv) {
      if (err) return next(err);
      if (!inv) return next(new Error('product not found: ' + item.productId));
      if ((inv.stock - inv.reserved) < item.quantity) {
        return next(new Error('insufficient stock for ' + item.productId));
      }
      inv.reserved += item.quantity;
      inv.save(function(err) {
        if (err) return next(err);
        idx++;
        reserveNext();
      });
    });
  }
  reserveNext();
});

module.exports = mongoose.model('Order', OrderSchema);
