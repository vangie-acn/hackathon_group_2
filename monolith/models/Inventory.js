var mongoose = require('mongoose');
// CIRCULAR: Inventory <-> Order. Order's pre-save reaches into Inventory; we reach back.
var Order = require('./Order');

var InventorySchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  name: String,
  sku: String,
  stock: { type: Number, default: 0 },
  reserved: { type: Number, default: 0 },
  reorderThreshold: { type: Number, default: 10 },
  price: { type: Number, default: 0 },
  updatedAt: Date
});

InventorySchema.virtual('available').get(function() {
  return this.stock - this.reserved;
});

// Buried business logic: whenever stock changes, if we drop below reorder threshold,
// walk every pending order that includes this product and flag it at-risk.
// (Yes, in a pre-save hook. Yes, with nested callbacks. Yes, this is why saves time out.)
InventorySchema.pre('save', function(next) {
  var inv = this;
  inv.updatedAt = new Date();
  var OrderModel = Order || require('./Order');
  if ((inv.stock - inv.reserved) >= inv.reorderThreshold) return next();
  OrderModel.find({ 'lineItems.productId': inv.productId, status: 'pending' }, function(err, orders) {
    if (err) return next(err);
    if (!orders || !orders.length) return next();
    var i = 0;
    function flagNext() {
      if (i >= orders.length) return next();
      orders[i].atRisk = true;
      orders[i].save(function(err) {
        if (err) return next(err);
        i++;
        flagNext();
      });
    }
    flagNext();
  });
});

module.exports = mongoose.model('Inventory', InventorySchema);
