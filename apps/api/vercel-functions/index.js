'use strict'

// Delegate the Vercel request handler to the project-compiled CommonJS output.
const compiled = require('../dist/api/index.js')
module.exports = compiled.default ?? compiled
