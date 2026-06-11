const db = require('../db/database');

const PrismaSegmentRepository = {
  async findAll() {
    return db.prisma.segment.findMany({
      orderBy: { createdAt: 'desc' }
    });
  },

  async findById(id) {
    return db.prisma.segment.findUnique({
      where: { id }
    });
  },

  async findByName(name) {
    return db.prisma.segment.findUnique({
      where: { name }
    });
  },

  async create(data) {
    return db.prisma.segment.create({
      data
    });
  },

  async update(id, updates) {
    return db.prisma.segment.update({
      where: { id },
      data: updates
    });
  },

  async delete(id) {
    try {
      await db.prisma.segment.delete({
        where: { id }
      });
      return true;
    } catch {
      return false;
    }
  }
};

const InMemorySegmentRepository = {
  async findAll() {
    const segments = db.memoryDb.getCollection('segments');
    return [...segments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findById(id) {
    const segments = db.memoryDb.getCollection('segments');
    return segments.find(s => s.id === id) || null;
  },

  async findByName(name) {
    const segments = db.memoryDb.getCollection('segments');
    return segments.find(s => s.name === name) || null;
  },

  async create(data) {
    return db.memoryDb.insert('segments', data);
  },

  async update(id, updates) {
    return db.memoryDb.update('segments', id, updates);
  },

  async delete(id) {
    return db.memoryDb.delete('segments', id);
  }
};

const SegmentRepository = {
  getImpl() {
    return db.getUsePrisma() ? PrismaSegmentRepository : InMemorySegmentRepository;
  },

  async findAll() {
    return this.getImpl().findAll();
  },

  async findById(id) {
    return this.getImpl().findById(id);
  },

  async findByName(name) {
    return this.getImpl().findByName(name);
  },

  async create(data) {
    return this.getImpl().create(data);
  },

  async update(id, updates) {
    return this.getImpl().update(id, updates);
  },

  async delete(id) {
    return this.getImpl().delete(id);
  }
};

module.exports = SegmentRepository;
