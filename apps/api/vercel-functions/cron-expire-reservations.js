'use strict'

// Delegate the Vercel Cron handler to the project-compiled CommonJS output.
const compiled = require('../dist/api/cron/expire-reservations.js')
module.exports = compiled.default ?? compiled
