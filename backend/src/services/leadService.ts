import prisma from '../config/database';
import logger from '../utils/logger';
import odooService from './odooService';

export interface CreateLeadData {
  name?: string;
  phone: string;
  email?: string;
  company?: string;
  interest?: string;
  budget?: number;
  urgency?: string;
  source: string;
  assignedTo?: string;
}

export interface UpdateLeadData {
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
  score?: string;
  interest?: string;
  budget?: number;
  urgency?: string;
  status?: string;
  assignedTo?: string;
  odooLeadId?: string;
  odooDealId?: string;
}

class LeadService {
  // Calculate lead score based on data
  calculateLeadScore(data: CreateLeadData): string {
    let score = 0;

    // Budget scoring
    if (data.budget) {
      if (data.budget > 10000) score += 30;
      else if (data.budget > 5000) score += 20;
      else score += 10;
    }

    // Urgency scoring
    if (data.urgency) {
      if (data.urgency === 'immediate') score += 25;
      else if (data.urgency === 'this_week') score += 15;
      else score += 5;
    }

    // Interest scoring
    if (data.interest) {
      if (data.interest === 'enterprise') score += 20;
      else if (data.interest === 'premium') score += 15;
      else score += 10;
    }

    // Has email (more contactable)
    if (data.email) score += 10;

    // Has company (B2B, higher value)
    if (data.company) score += 5;

    // Classification
    if (score >= 70) return 'HIGH';
    if (score >= 40) return 'MEDIUM';
    return 'LOW';
  }

  // Auto-assign lead to sales agent
  async autoAssignLead(): Promise<string | undefined> {
    const salesAgents = await prisma.user.findMany({
      where: { role: 'sales' },
      include: {
        assignedLeads: {
          where: {
            status: { in: ['NEW', 'CONTACTED'] },
          },
        },
      },
    });

    if (salesAgents.length === 0) return undefined;

    // Find agent with least active leads
    const agentWithLeastLeads = salesAgents.reduce((prev, current) => {
      return prev.assignedLeads.length < current.assignedLeads.length
        ? prev
        : current;
    });

    return agentWithLeastLeads.id;
  }

  // ⬇️ ONLY THIS METHOD IS MODIFIED — ODOO SYNC ADDED, NOTHING ELSE CHANGED
  async createLead(data: CreateLeadData) {
    // Calculate score
    const score = this.calculateLeadScore(data);

    // Auto-assign if not specified
    let assignedTo = data.assignedTo;
    if (!assignedTo) {
      assignedTo = await this.autoAssignLead();
    }

    const lead = await prisma.lead.create({
      data: {
        ...data,
        score,
        assignedTo,
        status: 'NEW',
      },
      include: {
        assignedUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    logger.info(`New lead created: ${lead.id} - Score: ${score}`);

    // ----------------------------
    // ✅ ODOO SYNC (ADDED EXACTLY AS YOU SENT)
    // ----------------------------
    if (process.env.ODOO_URL) {
      odooService
        .createLead(lead)
        .then((odooLeadId) => {
          prisma.lead
            .update({
              where: { id: lead.id },
              data: { odooLeadId: odooLeadId.toString() },
            })
            .catch((err) => logger.error('Failed to update Odoo lead ID:', err));
        })
        .catch((err) => logger.error('Odoo sync failed:', err));
    }

    return lead;
  }

  async getAllLeads(filters?: {
    status?: string;
    score?: string;
    source?: string;
    assignedTo?: string;
  }) {
    const leads = await prisma.lead.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.score && { score: filters.score }),
        ...(filters?.source && { source: filters.source }),
        ...(filters?.assignedTo && { assignedTo: filters.assignedTo }),
      },
      include: {
        assignedUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return leads;
  }

  async getLeadById(leadId: string) {
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        assignedUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!lead) {
      throw new Error('Lead not found');
    }

    return lead;
  }

  async updateLead(leadId: string, data: UpdateLeadData) {
    const lead = await prisma.lead.update({
      where: { id: leadId },
      data,
      include: {
        assignedUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    logger.info(`Lead updated: ${leadId}`);

    return lead;
  }

  async deleteLead(leadId: string) {
    await prisma.lead.delete({
      where: { id: leadId },
    });

    logger.info(`Lead deleted: ${leadId}`);

    return { message: 'Lead deleted successfully' };
  }

  async getLeadStats(userId?: string) {
    const where = userId ? { assignedTo: userId } : {};

    const [total, newLeads, contacted, qualified, converted, lost] =
      await Promise.all([
        prisma.lead.count({ where }),
        prisma.lead.count({ where: { ...where, status: 'NEW' } }),
        prisma.lead.count({ where: { ...where, status: 'CONTACTED' } }),
        prisma.lead.count({ where: { ...where, status: 'QUALIFIED' } }),
        prisma.lead.count({ where: { ...where, status: 'CONVERTED' } }),
        prisma.lead.count({ where: { ...where, status: 'LOST' } }),
      ]);

    const [highScore, mediumScore, lowScore] = await Promise.all([
      prisma.lead.count({ where: { ...where, score: 'HIGH' } }),
      prisma.lead.count({ where: { ...where, score: 'MEDIUM' } }),
      prisma.lead.count({ where: { ...where, score: 'LOW' } }),
    ]);

    return {
      total,
      byStatus: {
        new: newLeads,
        contacted,
        qualified,
        converted,
        lost,
      },
      byScore: {
        high: highScore,
        medium: mediumScore,
        low: lowScore,
      },
      conversionRate:
        total > 0 ? ((converted / total) * 100).toFixed(2) + '%' : '0%',
    };
  }
}

export default new LeadService();
