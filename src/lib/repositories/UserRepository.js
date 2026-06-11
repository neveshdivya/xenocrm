const db = require('../db/database');

const PrismaUserRepository = {
  async findByEmail(email) {
    return db.prisma.user.findUnique({
      where: { email }
    });
  },

  async findById(id) {
    return db.prisma.user.findUnique({
      where: { id }
    });
  },

  async create(userData) {
    return db.prisma.user.create({
      data: userData
    });
  }
};

const InMemoryUserRepository = {
  async findByEmail(email) {
    const users = db.memoryDb.getCollection('users');
    return users.find(u => u.email === email) || null;
  },

  async findById(id) {
    const users = db.memoryDb.getCollection('users');
    return users.find(u => u.id === id) || null;
  },

  async create(userData) {
    return db.memoryDb.insert('users', userData);
  }
};

const UserRepository = {
  getImpl() {
    return db.getUsePrisma() ? PrismaUserRepository : InMemoryUserRepository;
  },

  async findByEmail(email) {
    return this.getImpl().findByEmail(email);
  },

  async findById(id) {
    return this.getImpl().findById(id);
  },

  async create(userData) {
    return this.getImpl().create(userData);
  }
};

module.exports = UserRepository;
