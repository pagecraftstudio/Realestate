'use strict'

// Delegate to the TypeScript-compiled cron handler in dist.
const compiled = require('../../dist/api/cron/expire-reservations.js')
module.exports = compiled.default ?? compiled
