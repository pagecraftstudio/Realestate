'use strict'

// Vercel discovers JavaScript functions in api/. The handler implementation
// is compiled by the API TypeScript build into dist/src/vercel/api-handler.js.
const compiled = require('../dist/src/vercel/api-handler.js')
module.exports = compiled.default ?? compiled
