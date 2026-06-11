const db = require('../db/database');

const PrismaCampaignEventLogRepository = {
  async create(data) {
    return db.prisma.campaignEventLog.create({
      data
    });
  },

  async findByCampaignId(campaignId) {
    return db.prisma.campaignEventLog.findMany({
      where: { campaignId },
      orderBy: { timestamp: 'desc' }
    });
  },

  async findRecent(limit = 50) {
    return db.prisma.campaignEventLog.findMany({
      take: limit,
      orderBy: { timestamp: 'desc' },
      include: {
        campaign: true
      }
    });
  }
};

const InMemoryCampaignEventLogRepository = {
  async create(data) {
    return db.memoryDb.insert('eventLogs', data);
  },

  async findByCampaignId(campaignId) {
    const logs = db.memoryDb.getCollection('eventLogs');
    return logs
      .filter(l => l.campaignId === campaignId)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  },

  async findRecent(limit = 50) {
    const logs = db.memoryDb.getCollection('eventLogs');
    const campaigns = db.memoryDb.getCollection('campaigns');
    
    // Sort descending
    const sortedLogs = [...logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const recent = sortedLogs.slice(0, limit);
    
    return recent.map(log => ({
      ...log,
      campaign: campaigns.find(c => c.id === log.campaignId) || null
    }));
  }
};

const CampaignEventLogRepository = {
  getImpl() {
    return db.getUsePrisma() ? PrismaCampaignEventLogRepository : InMemoryCampaignEventLogRepository;
  },

  async create(data) {
    return this.getImpl().create(data);
  },

  async findByCampaignId(campaignId) {
    return this.getImpl().findByCampaignId(campaignId);
  },

  async findRecent(limit = 50) {
    return this.getImpl().findRecent(limit);
  }
};

module.exports = CampaignEventLogRepository;
