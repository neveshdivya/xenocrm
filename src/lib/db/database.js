const { PrismaClient } = require('@prisma/client');
const memoryDb = require('./memoryDb');

let prismaClient = null;
let usePrisma = false;

if (process.env.DATABASE_URL) {
  try {
    prismaClient = new PrismaClient({
      log: ['error'],
    });
    // We will verify the database connection during the first query or setup,
    // but for now, we mark usePrisma as true. We can do a quick check,
    // but PrismaClient constructor will not throw. If a query fails, we can fall back.
    usePrisma = true;
  } catch (err) {
    console.warn("⚠️ Prisma client initialization failed. Falling back to local memory database.", err.message);
    usePrisma = false;
  }
} else {
  console.log("ℹ️ DATABASE_URL not set. Running in Offline/Evaluation Mode using Local JSON Database.");
  usePrisma = false;
}

// Helper to check and test database health
async function checkDbConnection() {
  if (!usePrisma || !prismaClient) return false;
  try {
    // Run a simple query to ensure database is online
    await prismaClient.$queryRaw`SELECT 1`;
    return true;
  } catch (err) {
    console.warn("⚠️ PostgreSQL connection failed. Switching to local memory database for this session.");
    usePrisma = false;
    return false;
  }
}

module.exports = {
  prisma: prismaClient,
  memoryDb,
  getUsePrisma: () => usePrisma,
  setUsePrisma: (val) => { usePrisma = val; },
  checkDbConnection
};
