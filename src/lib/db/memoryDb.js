const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(process.cwd(), 'db.json');

const initialDb = {
  users: [],
  customers: [],
  orders: [],
  segments: [],
  campaigns: [],
  eventLogs: []
};

let dbInstance = null;

function loadDb() {
  if (dbInstance) return dbInstance;
  
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      dbInstance = JSON.parse(data);
      // Ensure all tables exist
      dbInstance = { ...initialDb, ...dbInstance };
    } else {
      dbInstance = { ...initialDb };
      saveDb();
    }
  } catch (error) {
    console.error("Failed to load local database, initializing in-memory", error);
    dbInstance = { ...initialDb };
  }
  return dbInstance;
}

function saveDb() {
  if (!dbInstance) return;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbInstance, null, 2), 'utf8');
  } catch (error) {
    console.error("Failed to save local database to disk", error);
  }
}

const memoryDb = {
  getCollection(name) {
    const db = loadDb();
    return db[name] || [];
  },

  setCollection(name, data) {
    const db = loadDb();
    db[name] = data;
    saveDb();
  },

  insert(collectionName, record) {
    const db = loadDb();
    if (!db[collectionName]) {
      db[collectionName] = [];
    }
    const newRecord = { 
      id: record.id || Math.random().toString(36).substring(2, 11),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...record 
    };
    db[collectionName].push(newRecord);
    saveDb();
    return newRecord;
  },

  insertMany(collectionName, records) {
    const db = loadDb();
    if (!db[collectionName]) {
      db[collectionName] = [];
    }
    const timestamp = new Date().toISOString();
    const inserted = records.map(record => ({
      id: record.id || Math.random().toString(36).substring(2, 11),
      createdAt: timestamp,
      updatedAt: timestamp,
      ...record
    }));
    db[collectionName].push(...inserted);
    saveDb();
    return inserted;
  },

  update(collectionName, id, updates) {
    const db = loadDb();
    const collection = db[collectionName] || [];
    const index = collection.findIndex(item => item.id === id);
    if (index === -1) return null;
    
    collection[index] = {
      ...collection[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    saveDb();
    return collection[index];
  },

  delete(collectionName, id) {
    const db = loadDb();
    const collection = db[collectionName] || [];
    const index = collection.findIndex(item => item.id === id);
    if (index === -1) return false;
    
    collection.splice(index, 1);
    saveDb();
    return true;
  },

  clearAll() {
    dbInstance = {
      users: [],
      customers: [],
      orders: [],
      segments: [],
      campaigns: [],
      eventLogs: []
    };
    saveDb();
  }
};

module.exports = memoryDb;
