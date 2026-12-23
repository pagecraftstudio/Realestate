'use strict'

// Vercel discovers JavaScript functions in api/. The handler implementation
// is compiled by the API TypeScript build into dist/src/vercel/cron-expire-reservations.js.
const compiled = require('../../dist/src/vercel/cron-expire-reservations.js')
module.exports = compiled.default ?? compiled
