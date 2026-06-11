const db = require('../db/database');

const PrismaOrderRepository = {
  async findAll() {
    return db.prisma.order.findMany();
  },

  async findByCustomerId(customerId) {
    return db.prisma.order.findMany({
      where: { customerId }
    });
  },

  async create(orderData) {
    return db.prisma.order.create({
      data: orderData
    });
  },

  async createMany(ordersList) {
    return db.prisma.order.createMany({
      data: ordersList,
      skipDuplicates: true
    });
  }
};

const InMemoryOrderRepository = {
  async findAll() {
    return db.memoryDb.getCollection('orders');
  },

  async findByCustomerId(customerId) {
    const orders = db.memoryDb.getCollection('orders');
    return orders.filter(o => o.customerId === customerId);
  },

  async create(orderData) {
    return db.memoryDb.insert('orders', orderData);
  },

  async createMany(ordersList) {
    return db.memoryDb.insertMany('orders', ordersList);
  }
};

const OrderRepository = {
  getImpl() {
    return db.getUsePrisma() ? PrismaOrderRepository : InMemoryOrderRepository;
  },

  async findAll() {
    return this.getImpl().findAll();
  },

  async findByCustomerId(customerId) {
    return this.getImpl().findByCustomerId(customerId);
  },

  async create(orderData) {
    return this.getImpl().create(orderData);
  },

  async createMany(ordersList) {
    return this.getImpl().createMany(ordersList);
  }
};

module.exports = OrderRepository;
