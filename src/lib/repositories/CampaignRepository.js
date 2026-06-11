const db = require('../db/database');

const PrismaCampaignRepository = {
  async findAll() {
    return db.prisma.campaign.findMany({
      include: { segment: true },
      orderBy: { createdAt: 'desc' }
    });
  },

  async findById(id) {
    return db.prisma.campaign.findUnique({
      where: { id },
      include: { segment: true }
    });
  },

  async create(data) {
    return db.prisma.campaign.create({
      data,
      include: { segment: true }
    });
  },

  async update(id, updates) {
    return db.prisma.campaign.update({
      where: { id },
      data: updates,
      include: { segment: true }
    });
  },

  async incrementStats(id, field, amount = 1) {
    return db.prisma.campaign.update({
      where: { id },
      data: {
        [field]: {
          increment: amount
        }
      }
    });
  },

  async getCampaignMetrics() {
    const aggregate = await db.prisma.campaign.aggregate({
      _sum: {
        sentCount: true,
        deliveredCount: true,
        failedCount: true,
        openedCount: true,
        readCount: true,
        clickedCount: true,
        convertedCount: true
      },
      _count: {
        id: true
      }
    });

    const activeCount = await db.prisma.campaign.count({
      where: { status: 'PROCESSING' }
    });

    const sums = aggregate._sum || {};
    return {
      totalCampaigns: aggregate._count.id || 0,
      activeCampaigns: activeCount || 0,
      sentCount: sums.sentCount || 0,
      deliveredCount: sums.deliveredCount || 0,
      failedCount: sums.failedCount || 0,
      openedCount: sums.openedCount || 0,
      readCount: sums.readCount || 0,
      clickedCount: sums.clickedCount || 0,
      convertedCount: sums.convertedCount || 0
    };
  }
};

const InMemoryCampaignRepository = {
  async findAll() {
    const campaigns = db.memoryDb.getCollection('campaigns');
    const segments = db.memoryDb.getCollection('segments');
    return campaigns.map(camp => ({
      ...camp,
      segment: segments.find(s => s.id === camp.segmentId) || null
    })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findById(id) {
    const campaigns = db.memoryDb.getCollection('campaigns');
    const segments = db.memoryDb.getCollection('segments');
    const campaign = campaigns.find(c => c.id === id);
    if (!campaign) return null;
    return {
      ...campaign,
      segment: segments.find(s => s.id === campaign.segmentId) || null
    };
  },

  async create(data) {
    const inserted = db.memoryDb.insert('campaigns', {
      status: 'DRAFT',
      sentCount: 0,
      deliveredCount: 0,
      failedCount: 0,
      openedCount: 0,
      readCount: 0,
      clickedCount: 0,
      convertedCount: 0,
      ...data
    });
    const segments = db.memoryDb.getCollection('segments');
    return {
      ...inserted,
      segment: segments.find(s => s.id === inserted.segmentId) || null
    };
  },

  async update(id, updates) {
    const updated = db.memoryDb.update('campaigns', id, updates);
    if (!updated) return null;
    const segments = db.memoryDb.getCollection('segments');
    return {
      ...updated,
      segment: segments.find(s => s.id === updated.segmentId) || null
    };
  },

  async incrementStats(id, field, amount = 1) {
    const campaigns = db.memoryDb.getCollection('campaigns');
    const index = campaigns.findIndex(c => c.id === id);
    if (index === -1) return null;
    const campaign = campaigns[index];
    campaign[field] = (campaign[field] || 0) + amount;
    db.memoryDb.setCollection('campaigns', campaigns);
    return campaign;
  },

  async getCampaignMetrics() {
    const campaigns = db.memoryDb.getCollection('campaigns');
    
    let sentCount = 0;
    let deliveredCount = 0;
    let failedCount = 0;
    let openedCount = 0;
    let readCount = 0;
    let clickedCount = 0;
    let convertedCount = 0;
    let activeCampaigns = 0;

    campaigns.forEach(c => {
      sentCount += c.sentCount || 0;
      deliveredCount += c.deliveredCount || 0;
      failedCount += c.failedCount || 0;
      openedCount += c.openedCount || 0;
      readCount += c.readCount || 0;
      clickedCount += c.clickedCount || 0;
      convertedCount += c.convertedCount || 0;
      if (c.status === 'PROCESSING') {
        activeCampaigns++;
      }
    });

    return {
      totalCampaigns: campaigns.length,
      activeCampaigns,
      sentCount,
      deliveredCount,
      failedCount,
      openedCount,
      readCount,
      clickedCount,
      convertedCount
    };
  }
};

const CampaignRepository = {
  getImpl() {
    return db.getUsePrisma() ? PrismaCampaignRepository : InMemoryCampaignRepository;
  },

  async findAll() {
    return this.getImpl().findAll();
  },

  async findById(id) {
    return this.getImpl().findById(id);
  },

  async create(data) {
    return this.getImpl().create(data);
  },

  async update(id, updates) {
    return this.getImpl().update(id, updates);
  },

  async incrementStats(id, field, amount = 1) {
    return this.getImpl().incrementStats(id, field, amount);
  },

  async getCampaignMetrics() {
    return this.getImpl().getCampaignMetrics();
  }
};

module.exports = CampaignRepository;
