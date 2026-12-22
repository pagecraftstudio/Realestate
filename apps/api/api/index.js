'use strict'

// Vercel's Node builder should load the compiled CommonJS handler,
// not type-check the TypeScript source as an independent function.
const compiled = require('../dist/api/index.js')
module.exports = compiled.default ?? compiled
