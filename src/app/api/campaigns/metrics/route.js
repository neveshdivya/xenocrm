const { NextResponse } = require('next/server');
const CustomerRepository = require('../../../../lib/repositories/CustomerRepository');
const CampaignRepository = require('../../../../lib/repositories/CampaignRepository');
const CampaignEventLogRepository = require('../../../../lib/repositories/CampaignEventLogRepository');
const SegmentRepository = require('../../../../lib/repositories/SegmentRepository');
const SegmentService = require('../../../../lib/services/SegmentService');
const { getCurrentUser } = require('../../../../lib/auth');

async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 1. Get Core DB metrics
    const dbMetrics = await CustomerRepository.getDashboardMetrics();
    const campMetrics = await CampaignRepository.getCampaignMetrics();

    // 2. Load all customers and campaigns for breakdowns
    const allCustomers = await CustomerRepository.findAll();
    const allCampaigns = await CampaignRepository.findAll();
    const recentLogs = await CampaignEventLogRepository.findRecent(12);

    // 3. Channel breakdown aggregation
    const channelBreakdown = {
      Email: { sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0, count: 0 },
      WhatsApp: { sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0, count: 0 },
      SMS: { sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0, count: 0 },
      RCS: { sent: 0, delivered: 0, opened: 0, clicked: 0, converted: 0, count: 0 }
    };

    allCampaigns.forEach(c => {
      const ch = c.channel;
      if (channelBreakdown[ch]) {
        channelBreakdown[ch].sent += c.sentCount || 0;
        channelBreakdown[ch].delivered += c.deliveredCount || 0;
        channelBreakdown[ch].opened += (c.openedCount || 0) + (c.readCount || 0);
        channelBreakdown[ch].clicked += c.clickedCount || 0;
        channelBreakdown[ch].converted += c.convertedCount || 0;
        channelBreakdown[ch].count++;
      }
    });

    // 4. Acquisition source aggregation
    const acquisitionBreakdown = {};
    allCustomers.forEach(c => {
      const src = c.acquisitionSource || 'Direct';
      if (!acquisitionBreakdown[src]) {
        acquisitionBreakdown[src] = { count: 0, revenue: 0, name: src };
      }
      acquisitionBreakdown[src].count++;
      acquisitionBreakdown[src].revenue += c.lifetimeValue || 0;
    });

    const acquisitionData = Object.values(acquisitionBreakdown).map(item => ({
      ...item,
      avgLtv: Math.round(item.revenue / item.count)
    })).sort((a, b) => b.revenue - a.revenue);

    // 5. Demographics Age distribution
    const ageRanges = {
      '18-24': 0,
      '25-34': 0,
      '35-44': 0,
      '45-54': 0,
      '55+': 0
    };
    allCustomers.forEach(c => {
      const age = c.age;
      if (!age) return;
      if (age <= 24) ageRanges['18-24']++;
      else if (age <= 34) ageRanges['25-34']++;
      else if (age <= 44) ageRanges['35-44']++;
      else if (age <= 54) ageRanges['45-54']++;
      else ageRanges['55+']++;
    });

    const ageData = Object.keys(ageRanges).map(key => ({
      range: key,
      count: ageRanges[key]
    }));

    // 6. Demographics Category preference distribution
    const categoryCounts = {};
    allCustomers.forEach(c => {
      const prefs = c.preferences || [];
      prefs.forEach(p => {
        categoryCounts[p] = (categoryCounts[p] || 0) + 1;
      });
    });
    const categoryData = Object.keys(categoryCounts).map(key => ({
      name: key,
      value: categoryCounts[key]
    })).sort((a, b) => b.value - a.value);

    // 7. Get saved segments details
    const savedSegments = await SegmentRepository.findAll();
    const segmentsWithSizes = await Promise.all(savedSegments.slice(0, 5).map(async (seg) => {
      const size = await SegmentService.getAudienceSize(seg.rules);
      return { id: seg.id, name: seg.name, size };
    }));

    // 8. Return response package
    return NextResponse.json({
      summary: {
        totalCustomers: dbMetrics.totalCustomers,
        activeCustomers: dbMetrics.activeCustomers,
        revenue: dbMetrics.revenue,
        campaignsCount: campMetrics.totalCampaigns,
        activeCampaigns: campMetrics.activeCampaigns,
        sentCount: campMetrics.sentCount,
        deliveredCount: campMetrics.deliveredCount,
        openedCount: campMetrics.openedCount + campMetrics.readCount,
        clickedCount: campMetrics.clickedCount,
        convertedCount: campMetrics.convertedCount,
        // Calculate Rates
        deliveryRate: campMetrics.sentCount > 0 ? Math.round((campMetrics.deliveredCount / campMetrics.sentCount) * 1000) / 10 : 0,
        openRate: campMetrics.deliveredCount > 0 ? Math.round(((campMetrics.openedCount + campMetrics.readCount) / campMetrics.deliveredCount) * 1000) / 10 : 0,
        clickRate: (campMetrics.openedCount + campMetrics.readCount) > 0 ? Math.round((campMetrics.clickedCount / (campMetrics.openedCount + campMetrics.readCount)) * 1000) / 10 : 0,
        conversionRate: campMetrics.clickedCount > 0 ? Math.round((campMetrics.convertedCount / campMetrics.clickedCount) * 1000) / 10 : 0
      },
      channelBreakdown,
      acquisitionBreakdown: acquisitionData,
      demographics: {
        age: ageData,
        categories: categoryData
      },
      recentLogs,
      topSegments: segmentsWithSizes,
      recentCampaigns: allCampaigns.slice(0, 5)
    });

  } catch (err) {
    console.error("Campaign metrics GET error:", err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

module.exports = { GET };
