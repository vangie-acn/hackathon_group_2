exports.requestId = function(req, res, next) {
  req.id = Math.random().toString(36).substring(2, 10);
  next();
};
