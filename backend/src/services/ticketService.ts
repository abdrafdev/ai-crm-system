import prisma from '../config/database';
import logger from '../utils/logger';
import odooService from './odooService';
import emailService from './emailService'; // Make sure emailService exists and is correctly imported

export interface CreateTicketData {
  customerName?: string;
  phone: string;
  email?: string;
  issue: string;
  description?: string;
  category?: string;
  priority?: string;
  assignedTo?: string;
}

export interface UpdateTicketData {
  customerName?: string;
  phone?: string;
  email?: string;
  issue?: string;
  description?: string;
  status?: string;
  priority?: string;
  category?: string;
  assignedTo?: string;
  odooTicketId?: string;
}

class TicketService {
  // Calculate ticket priority based on keywords and urgency
  calculatePriority(issue: string, description?: string): string {
    const text = `${issue} ${description || ''}`.toLowerCase();

    const urgentKeywords = [
      'urgent',
      'emergency',
      'critical',
      'immediately',
      'asap',
      'broken',
      'not working',
      'down',
    ];

    const highKeywords = [
      'important',
      'problem',
      'error',
      'issue',
      'bug',
      'cannot',
      'unable',
    ];

    if (urgentKeywords.some((keyword) => text.includes(keyword))) {
      return 'URGENT';
    }

    if (highKeywords.some((keyword) => text.includes(keyword))) {
      return 'HIGH';
    }

    return 'MEDIUM';
  }

  // Auto-assign ticket to support agent
  async autoAssignTicket(): Promise<string | undefined> {
    const supportAgents = await prisma.user.findMany({
      where: { role: 'support' },
      include: {
        assignedTickets: {
          where: {
            status: { in: ['OPEN', 'IN_PROGRESS'] },
          },
        },
      },
    });

    if (supportAgents.length === 0) return undefined;

    const agentWithLeastTickets = supportAgents.reduce((prev, current) => {
      return prev.assignedTickets.length < current.assignedTickets.length
        ? prev
        : current;
    });

    return agentWithLeastTickets.id;
  }

  async createTicket(data: CreateTicketData) {
    const priority =
      data.priority || this.calculatePriority(data.issue, data.description);

    let assignedTo = data.assignedTo;
    if (!assignedTo) {
      assignedTo = await this.autoAssignTicket();
    }

    const ticket = await prisma.ticket.create({
      data: {
        ...data,
        priority,
        assignedTo,
        status: 'OPEN',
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

    logger.info(`New ticket created: ${ticket.id} - Priority: ${priority}`);

    // -----------------------------
    // 🔗 Sync to Odoo Helpdesk
    // -----------------------------
    if (process.env.ODOO_URL) {
      odooService
        .createTicket(ticket)
        .then((odooTicketId) => {
          prisma.ticket
            .update({
              where: { id: ticket.id },
              data: { odooTicketId: odooTicketId.toString() },
            })
            .catch((err) =>
              logger.error('Failed to update Odoo ticket ID:', err)
            );
        })
        .catch((err) => logger.error('Odoo sync failed:', err));
    }

    // -----------------------------
    // ✉️ Send email notification to assigned user
    // -----------------------------
    if (ticket.assignedUser) {
      emailService
        .sendTicketNotification(ticket, ticket.assignedUser)
        .catch((err) =>
          logger.error('Email notification failed:', err)
        );
    }

    return ticket;
  }

  async getAllTickets(filters?: {
    status?: string;
    priority?: string;
    category?: string;
    assignedTo?: string;
  }) {
    const tickets = await prisma.ticket.findMany({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.priority && { priority: filters.priority }),
        ...(filters?.category && { category: filters.category }),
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
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    return tickets;
  }

  async getTicketById(ticketId: string) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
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

    if (!ticket) {
      throw new Error('Ticket not found');
    }

    return ticket;
  }

  async updateTicket(ticketId: string, data: UpdateTicketData) {
    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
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

    logger.info(`Ticket updated: ${ticketId}`);

    return ticket;
  }

  async resolveTicket(ticketId: string) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new Error('Ticket not found');
    }

    const resolutionTime = Math.floor(
      (new Date().getTime() - ticket.createdAt.getTime()) / (1000 * 60)
    );

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
        resolutionTime,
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

    logger.info(`Ticket resolved: ${ticketId} - Time: ${resolutionTime} mins`);

    return updatedTicket;
  }

  async deleteTicket(ticketId: string) {
    await prisma.ticket.delete({
      where: { id: ticketId },
    });

    logger.info(`Ticket deleted: ${ticketId}`);

    return { message: 'Ticket deleted successfully' };
  }

  async getTicketStats(userId?: string) {
    const where = userId ? { assignedTo: userId } : {};

    const [total, open, inProgress, resolved, closed] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.count({ where: { ...where, status: 'OPEN' } }),
      prisma.ticket.count({ where: { ...where, status: 'IN_PROGRESS' } }),
      prisma.ticket.count({ where: { ...where, status: 'RESOLVED' } }),
      prisma.ticket.count({ where: { ...where, status: 'CLOSED' } }),
    ]);

    const [urgent, high, medium, low] = await Promise.all([
      prisma.ticket.count({ where: { ...where, priority: 'URGENT' } }),
      prisma.ticket.count({ where: { ...where, priority: 'HIGH' } }),
      prisma.ticket.count({ where: { ...where, priority: 'MEDIUM' } }),
      prisma.ticket.count({ where: { ...where, priority: 'LOW' } }),
    ]);

    const resolvedTickets = await prisma.ticket.findMany({
      where: {
        ...where,
        status: 'RESOLVED',
        resolutionTime: { not: null },
      },
      select: {
        resolutionTime: true,
      },
    });

    const avgResolutionTime =
      resolvedTickets.length > 0
        ? Math.floor(
            resolvedTickets.reduce(
              (sum, ticket) => sum + (ticket.resolutionTime || 0),
              0
            ) / resolvedTickets.length
          )
        : 0;

    return {
      total,
      byStatus: {
        open,
        inProgress,
        resolved,
        closed,
      },
      byPriority: {
        urgent,
        high,
        medium,
        low,
      },
      avgResolutionTime: `${avgResolutionTime} minutes`,
      resolutionRate:
        total > 0 ? ((resolved / total) * 100).toFixed(2) + '%' : '0%',
    };
  }
}

export default new TicketService();
