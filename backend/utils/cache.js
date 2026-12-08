const NodeCache = require('node-cache');

// ponytail: in-memory node-cache is per-instance; swap for Redis before horizontal scaling.
module.exports = new NodeCache({ stdTTL: 60 });
