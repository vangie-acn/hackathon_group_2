var express = require('express');
var http = require('http');
var mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URL || 'mongodb://localhost/northwind');

var app = express();

app.configure(function(){
  app.set('port', process.env.PORT || 3000);
  app.use(express.logger('dev'));
  app.use(express.bodyParser());
  app.use(express.cookieParser('northwind-secret'));
  app.use(express.session({ secret: 'northwind-secret' }));
  app.use(require('./middleware/logger').requestId);
  app.use(require('./middleware/auth').populate);
  app.use(app.router);
});

app.configure('development', function(){
  app.use(express.errorHandler());
});

require('./routes/auth')(app);
require('./routes/customers')(app);
require('./routes/orders')(app);
require('./routes/inventory')(app);
require('./routes/shipping')(app);
require('./routes/reports')(app);

http.createServer(app).listen(app.get('port'), function(){
  console.log('Northwind monolith listening on port ' + app.get('port'));
});
