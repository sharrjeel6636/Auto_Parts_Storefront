// Vercel runs this one function for every /api and /photos request (see vercel.json).
// The screens in public/ are served by Vercel directly.
'use strict';

const { createApp } = require('../lib/app');

module.exports = createApp();
