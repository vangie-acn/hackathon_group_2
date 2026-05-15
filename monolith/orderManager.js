// God class. Knows about everything. Touches every model.
// Originally introduced to "coordinate" cross-cutting flows.
// Has since grown to cover reports, customer billing, warehouse notifications,
// revenue ledger writes, and lifetime-value math. Do not extend without a heavy sigh.

var Order = require('./models/Order');
var Inventory = require('./models/Inventory');
var Shipment = require('./models/Shipment');
var Customer = require('./models/Customer');
var User = require('./models/User');

function OrderManager() {
  this.taxRate = 0.08;
  this.shippingFlat = 5.00;
  this.warehouseQueue = [];
  this.revenueLedger = [];
}

OrderManager.prototype.createOrder = function(payload, actingUser, cb) {
  var self = this;
  Customer.findById(payload.customerId, function(err, customer) {
    if (err) return cb(err);
    if (!customer) return cb(new Error('customer not found'));
    if (customer.flagged) return cb(new Error('customer flagged - manual review'));
    var idx = 0;
    var resolved = [];
    function lookupNext() {
      if (idx >= payload.lineItems.length) {
        var order = new Order({
          customerId: customer._id,
          lineItems: resolved,
          createdBy: actingUser && actingUser._id
        });
        order.save(function(err, savedOrder) {
          if (err) return cb(err);
          Shipment.create({
            orderId: savedOrder._id,
            carrier: payload.carrier || 'UPS',
            expectedDeliveryAt: new Date(Date.now() + 5 * 24 * 3600 * 1000)
          }, function(err, ship) {
            if (err) return cb(err);
            self.notifyWarehouse(savedOrder, function(err) {
              if (err) return cb(err);
              self.recordRevenue(savedOrder, function(err) {
                if (err) return cb(err);
                self.updateCustomerLifetimeValue(customer, savedOrder, function(err) {
                  if (err) return cb(err);
                  cb(null, { order: savedOrder, shipment: ship });
                });
              });
            });
          });
        });
        return;
      }
      var item = payload.lineItems[idx];
      Inventory.findOne({ productId: item.productId }, function(err, inv) {
        if (err) return cb(err);
        if (!inv) return cb(new Error('product not found: ' + item.productId));
        resolved.push({
          productId: inv.productId,
          name: inv.name,
          quantity: item.quantity,
          unitPrice: inv.price
        });
        idx++;
        lookupNext();
      });
    }
    lookupNext();
  });
};

OrderManager.prototype.cancelOrder = function(orderId, cb) {
  Order.findById(orderId, function(err, order) {
    if (err) return cb(err);
    if (!order) return cb(new Error('order not found'));
    if (order.status === 'shipped' || order.status === 'delivered') {
      return cb(new Error('cannot cancel ' + order.status + ' order'));
    }
    var i = 0;
    function releaseNext() {
      if (i >= order.lineItems.length) {
        order.status = 'cancelled';
        order.save(function(err) {
          if (err) return cb(err);
          Customer.findById(order.customerId, function(err, cust) {
            if (err) return cb(err);
            cust.balance -= order.total;
            cust.save(function(err) {
              if (err) return cb(err);
              Shipment.findOne({ orderId: order._id }, function(err, ship) {
                if (err) return cb(err);
                if (!ship) return cb(null, order);
                ship.status = 'cancelled';
                ship.save(function(err) {
                  if (err) return cb(err);
                  cb(null, order);
                });
              });
            });
          });
        });
        return;
      }
      var item = order.lineItems[i];
      Inventory.findOne({ productId: item.productId }, function(err, inv) {
        if (err) return cb(err);
        if (inv) {
          inv.reserved -= item.quantity;
          inv.save(function(err) {
            if (err) return cb(err);
            i++;
            releaseNext();
          });
        } else {
          i++;
          releaseNext();
        }
      });
    }
    releaseNext();
  });
};

OrderManager.prototype.notifyWarehouse = function(order, cb) {
  this.warehouseQueue.push({ orderId: order._id, at: new Date() });
  process.nextTick(cb);
};

OrderManager.prototype.recordRevenue = function(order, cb) {
  this.revenueLedger.push({ orderId: order._id, amount: order.total, at: new Date() });
  process.nextTick(cb);
};

OrderManager.prototype.updateCustomerLifetimeValue = function(customer, order, cb) {
  customer.lifetimeValue = (customer.lifetimeValue || 0) + (order.total || 0);
  customer.save(cb);
};

OrderManager.prototype.getReports = function(cb) {
  Order.find({}, function(err, orders) {
    if (err) return cb(err);
    Customer.find({}, function(err, customers) {
      if (err) return cb(err);
      Shipment.find({}, function(err, shipments) {
        if (err) return cb(err);
        Inventory.find({}, function(err, inventory) {
          if (err) return cb(err);
          User.find({}, function(err, users) {
            if (err) return cb(err);
            var totalRevenue = 0;
            for (var i = 0; i < orders.length; i++) totalRevenue += (orders[i].total || 0);
            cb(null, {
              orderCount: orders.length,
              customerCount: customers.length,
              shipmentCount: shipments.length,
              inventoryCount: inventory.length,
              userCount: users.length,
              totalRevenue: totalRevenue,
              delayedShipments: shipments.filter(function(s){ return s.status === 'delayed'; }).length
            });
          });
        });
      });
    });
  });
};

module.exports = new OrderManager();
