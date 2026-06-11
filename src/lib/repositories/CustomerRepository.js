const db = require('../db/database');

const PrismaCustomerRepository = {
  async findAll() {
    return db.prisma.customer.findMany({
      include: { orders: true }
    });
  },

  async findById(id) {
    return db.prisma.customer.findUnique({
      where: { id },
      include: { orders: true }
    });
  },

  async findByEmail(email) {
    return db.prisma.customer.findUnique({
      where: { email },
      include: { orders: true }
    });
  },

  async create(data) {
    return db.prisma.customer.create({
      data,
      include: { orders: true }
    });
  },

  async createMany(dataList) {
    // Prisma createMany is fast but doesn't return created objects in some DBs.
    // We will run a transaction or a normal createMany.
    return db.prisma.customer.createMany({
      data: dataList,
      skipDuplicates: true
    });
  },

  async update(id, updates) {
    return db.prisma.customer.update({
      where: { id },
      data: updates,
      include: { orders: true }
    });
  },

  async getDashboardMetrics() {
    const totalCustomers = await db.prisma.customer.count();
    
    // Active customers: ordered in last 90 days
    const activeCutoff = new Date();
    activeCutoff.setDate(activeCutoff.getDate() - 90);
    const activeCustomers = await db.prisma.customer.count({
      where: {
        lastPurchaseDate: {
          gte: activeCutoff
        }
      }
    });

    const ltvAgg = await db.prisma.customer.aggregate({
      _sum: {
        lifetimeValue: true
      }
    });
    const revenue = ltvAgg._sum.lifetimeValue || 0;

    return {
      totalCustomers,
      activeCustomers,
      revenue
    };
  }
};

const InMemoryCustomerRepository = {
  async findAll() {
    const customers = db.memoryDb.getCollection('customers');
    const orders = db.memoryDb.getCollection('orders');
    // Map orders to customers
    return customers.map(c => ({
      ...c,
      orders: orders.filter(o => o.customerId === c.id)
    }));
  },

  async findById(id) {
    const customers = db.memoryDb.getCollection('customers');
    const orders = db.memoryDb.getCollection('orders');
    const customer = customers.find(c => c.id === id);
    if (!customer) return null;
    return {
      ...customer,
      orders: orders.filter(o => o.customerId === id)
    };
  },

  async findByEmail(email) {
    const customers = db.memoryDb.getCollection('customers');
    const orders = db.memoryDb.getCollection('orders');
    const customer = customers.find(c => c.email === email);
    if (!customer) return null;
    return {
      ...customer,
      orders: orders.filter(o => o.customerId === customer.id)
    };
  },

  async create(data) {
    const inserted = db.memoryDb.insert('customers', {
      preferences: [],
      lifetimeValue: 0.0,
      orderCount: 0,
      ...data
    });
    return { ...inserted, orders: [] };
  },

  async createMany(dataList) {
    const formatted = dataList.map(c => ({
      preferences: [],
      lifetimeValue: 0.0,
      orderCount: 0,
      ...c
    }));
    return db.memoryDb.insertMany('customers', formatted);
  },

  async update(id, updates) {
    const updated = db.memoryDb.update('customers', id, updates);
    if (!updated) return null;
    const orders = db.memoryDb.getCollection('orders');
    return {
      ...updated,
      orders: orders.filter(o => o.customerId === id)
    };
  },

  async getDashboardMetrics() {
    const customers = db.memoryDb.getCollection('customers');
    const totalCustomers = customers.length;

    // Active customers: ordered in last 90 days
    const activeCutoff = new Date();
    activeCutoff.setDate(activeCutoff.getDate() - 90);
    const activeCutoffStr = activeCutoff.toISOString();

    const activeCustomers = customers.filter(c => c.lastPurchaseDate && c.lastPurchaseDate >= activeCutoffStr).length;
    const revenue = customers.reduce((sum, c) => sum + (c.lifetimeValue || 0), 0);

    return {
      totalCustomers,
      activeCustomers,
      revenue
    };
  }
};

const CustomerRepository = {
  getImpl() {
    return db.getUsePrisma() ? PrismaCustomerRepository : InMemoryCustomerRepository;
  },

  async findAll() {
    return this.getImpl().findAll();
  },

  async findById(id) {
    return this.getImpl().findById(id);
  },

  async findByEmail(email) {
    return this.getImpl().findByEmail(email);
  },

  async create(data) {
    return this.getImpl().create(data);
  },

  async createMany(dataList) {
    return this.getImpl().createMany(dataList);
  },

  async update(id, updates) {
    return this.getImpl().update(id, updates);
  },

  async getDashboardMetrics() {
    return this.getImpl().getDashboardMetrics();
  }
};

module.exports = CustomerRepository;
