// Vercel looks for files inside /api and turns each one into a serverless
// function. This file just re-exports the existing Express app -- all
// routes (/api/auth/..., /api/account/...) are handled by that app exactly
// as they are when running locally with `node src/server.js`.

require("dotenv").config();
const app = require("../backend/src/app");
const { sequelize } = require("../backend/src/models");

// Serverless cold starts don't run server.js, so make sure the tables
// exist before the first request is handled. sequelize.sync() without
// { force: true } is safe to call repeatedly -- it only creates tables
// that don't exist yet, it never drops data.
let syncPromise = null;

module.exports = async (req, res) => {
  if (!syncPromise) {
    syncPromise = sequelize.sync().catch((err) => {
      syncPromise = null; // allow retry on the next request if it failed
      throw err;
    });
  }
  await syncPromise;
  return app(req, res);
};
