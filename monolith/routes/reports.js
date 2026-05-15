var orderManager = require('../orderManager');
var auth = require('../middleware/auth');

module.exports = function(app) {
  app.get('/reports/summary', auth.required, function(req, res) {
    orderManager.getReports(function(err, summary) {
      if (err) return res.send(500, err.message);
      res.send(200, summary);
    });
  });
};
