import nodemailer from 'nodemailer';
import logger from '../utils/logger';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

class EmailService {
  async sendLeadNotification(lead: any, assignedUser: any) {
    try {
      if (!assignedUser?.email) return;

      const subject = `New Lead Assigned: ${lead.name || lead.phone}`;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #8b5cf6;">New Lead Assigned to You</h2>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${lead.name || 'Unknown'}</p>
            <p><strong>Phone:</strong> ${lead.phone}</p>
            <p><strong>Email:</strong> ${lead.email || 'N/A'}</p>
            <p><strong>Company:</strong> ${lead.company || 'N/A'}</p>
            <p><strong>Score:</strong> <span style="color: ${
              lead.score === 'HIGH' ? '#ef4444' : lead.score === 'MEDIUM' ? '#f59e0b' : '#10b981'
            };">${lead.score}</span></p>
            <p><strong>Interest:</strong> ${lead.interest || 'N/A'}</p>
            <p><strong>Budget:</strong> ${lead.budget ? `$${lead.budget}` : 'N/A'}</p>
            <p><strong>Source:</strong> ${lead.source}</p>
          </div>
          <p>Please follow up with this lead at your earliest convenience.</p>
          <a href="${process.env.FRONTEND_URL}/dashboard/leads" 
             style="display: inline-block; background: #8b5cf6; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 8px; margin-top: 20px;">
            View Lead in Dashboard
          </a>
        </div>
      `;

      await transporter.sendMail({
        from: `"AI CRM System" <${process.env.SMTP_USER}>`,
        to: assignedUser.email,
        subject,
        html,
      });

      logger.info(`Lead notification sent to ${assignedUser.email}`);
    } catch (error: any) {
      logger.error('Send lead notification error:', error.message);
    }
  }

  async sendTicketNotification(ticket: any, assignedUser: any) {
    try {
      if (!assignedUser?.email) return;

      const subject = `New Ticket Assigned: ${ticket.issue}`;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #8b5cf6;">New Support Ticket Assigned</h2>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Issue:</strong> ${ticket.issue}</p>
            <p><strong>Customer:</strong> ${ticket.customerName || 'Unknown'}</p>
            <p><strong>Phone:</strong> ${ticket.phone}</p>
            <p><strong>Email:</strong> ${ticket.email || 'N/A'}</p>
            <p><strong>Priority:</strong> <span style="color: ${
              ticket.priority === 'URGENT'
                ? '#dc2626'
                : ticket.priority === 'HIGH'
                ? '#f97316'
                : '#facc15'
            };">${ticket.priority}</span></p>
            ${ticket.description ? `<p><strong>Description:</strong> ${ticket.description}</p>` : ''}
          </div>
          <p>Please address this ticket as soon as possible.</p>
          <a href="${process.env.FRONTEND_URL}/dashboard/tickets" 
             style="display: inline-block; background: #8b5cf6; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 8px; margin-top: 20px;">
            View Ticket in Dashboard
          </a>
        </div>
      `;

      await transporter.sendMail({
        from: `"AI CRM System" <${process.env.SMTP_USER}>`,
        to: assignedUser.email,
        subject,
        html,
      });

      logger.info(`Ticket notification sent to ${assignedUser.email}`);
    } catch (error: any) {
      logger.error('Send ticket notification error:', error.message);
    }
  }

  async sendWelcomeEmail(user: any) {
    try {
      const subject = 'Welcome to AI CRM System';
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #8b5cf6;">Welcome to AI CRM System!</h2>
          <p>Hi ${user.name},</p>
          <p>Your account has been successfully created. You can now access the dashboard and start managing your customer relationships with AI-powered automation.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Your Account Details:</strong></p>
            <p>Email: ${user.email}</p>
            <p>Role: ${user.role}</p>
          </div>
          <a href="${process.env.FRONTEND_URL}/dashboard" 
             style="display: inline-block; background: #8b5cf6; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 8px; margin-top: 20px;">
            Go to Dashboard
          </a>
        </div>
      `;

      await transporter.sendMail({
        from: `"AI CRM System" <${process.env.SMTP_USER}>`,
        to: user.email,
        subject,
        html,
      });

      logger.info(`Welcome email sent to ${user.email}`);
    } catch (error: any) {
      logger.error('Send welcome email error:', error.message);
    }
  }
}

export default new EmailService();