// Storage for the Board's Split tool: Redis hash split:<id>, one field per entry (an expense or a "paid back" record).
// Local dev without Redis: .split-data.json. See boardstore.js.
module.exports = require('./boardstore')('split');
