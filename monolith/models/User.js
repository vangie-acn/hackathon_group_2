var mongoose = require('mongoose');
var bcrypt = require('bcrypt');

var UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: String,
  role: { type: String, default: 'sales' },
  createdAt: { type: Date, default: Date.now }
});

UserSchema.pre('save', function(next) {
  var user = this;
  if (!user.isModified('passwordHash')) return next();
  if (user.passwordHash && user.passwordHash.length < 30) {
    bcrypt.hash(user.passwordHash, 10, function(err, hash) {
      if (err) return next(err);
      user.passwordHash = hash;
      next();
    });
  } else {
    next();
  }
});

UserSchema.methods.verifyPassword = function(plain, cb) {
  bcrypt.compare(plain, this.passwordHash, cb);
};

module.exports = mongoose.model('User', UserSchema);
