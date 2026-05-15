var mongoose = require('mongoose');

var CustomerSchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  address: {
    street: String,
    city: String,
    country: String,
    zip: String
  },
  orders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
  creditLimit: { type: Number, default: 1000 },
  balance: { type: Number, default: 0 },
  flagged: { type: Boolean, default: false },
  lifetimeValue: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: Date
});

// Buried business rule: a customer over their credit limit is auto-flagged.
CustomerSchema.pre('save', function(next) {
  var c = this;
  if (c.balance > c.creditLimit) {
    c.flagged = true;
  }
  c.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Customer', CustomerSchema);
