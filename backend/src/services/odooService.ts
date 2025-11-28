import axios from 'axios';
import logger from '../utils/logger';

const ODOO_URL = process.env.ODOO_URL;
const ODOO_DB = process.env.ODOO_DB;
const ODOO_USERNAME = process.env.ODOO_USERNAME;
const ODOO_API_KEY = process.env.ODOO_API_KEY;

class OdooService {
  private sessionId: string | null = null;

  async authenticate() {
    try {
      const response = await axios.post(`${ODOO_URL}/web/session/authenticate`, {
        jsonrpc: '2.0',
        params: {
          db: ODOO_DB,
          login: ODOO_USERNAME,
          password: ODOO_API_KEY,
        },
      });

      if (response.data.result && response.data.result.session_id) {
        this.sessionId = response.data.result.session_id;
        logger.info('Odoo authentication successful');
        return true;
      }

      return false;
    } catch (error: any) {
      logger.error('Odoo authentication failed:', error.message);
      return false;
    }
  }

  async createLead(leadData: any) {
    try {
      if (!this.sessionId) {
        await this.authenticate();
      }

      const response = await axios.post(
        `${ODOO_URL}/web/dataset/call_kw`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'crm.lead',
            method: 'create',
            args: [
              {
                name: leadData.name || 'Lead from CRM',
                contact_name: leadData.name,
                phone: leadData.phone,
                email_from: leadData.email,
                company_name: leadData.company,
                expected_revenue: leadData.budget,
                priority: leadData.score === 'HIGH' ? '3' : leadData.score === 'MEDIUM' ? '2' : '1',
                description: `Source: ${leadData.source}\nInterest: ${leadData.interest || 'N/A'}\nUrgency: ${leadData.urgency || 'N/A'}`,
              },
            ],
            kwargs: {},
          },
        },
        {
          headers: {
            Cookie: `session_id=${this.sessionId}`,
          },
        }
      );

      if (response.data.result) {
        logger.info(`Lead created in Odoo: ${response.data.result}`);
        return response.data.result; // Returns Odoo lead ID
      }

      throw new Error('Failed to create lead in Odoo');
    } catch (error: any) {
      logger.error('Odoo create lead error:', error.message);
      throw error;
    }
  }

  async createDeal(leadId: string, dealData: any) {
    try {
      if (!this.sessionId) {
        await this.authenticate();
      }

      // Convert lead to opportunity (deal)
      const response = await axios.post(
        `${ODOO_URL}/web/dataset/call_kw`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'crm.lead',
            method: 'write',
            args: [
              [parseInt(leadId)],
              {
                type: 'opportunity',
                stage_id: 1, // First stage
                expected_revenue: dealData.expectedRevenue,
              },
            ],
            kwargs: {},
          },
        },
        {
          headers: {
            Cookie: `session_id=${this.sessionId}`,
          },
        }
      );

      if (response.data.result) {
        logger.info(`Deal created in Odoo for lead: ${leadId}`);
        return true;
      }

      throw new Error('Failed to create deal in Odoo');
    } catch (error: any) {
      logger.error('Odoo create deal error:', error.message);
      throw error;
    }
  }

  async createTicket(ticketData: any) {
    try {
      if (!this.sessionId) {
        await this.authenticate();
      }

      const response = await axios.post(
        `${ODOO_URL}/web/dataset/call_kw`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'helpdesk.ticket',
            method: 'create',
            args: [
              {
                name: ticketData.issue,
                description: ticketData.description,
                partner_name: ticketData.customerName,
                partner_phone: ticketData.phone,
                partner_email: ticketData.email,
                priority: ticketData.priority === 'URGENT' ? '3' : ticketData.priority === 'HIGH' ? '2' : '1',
                ticket_type_id: 1, // Default type
              },
            ],
            kwargs: {},
          },
        },
        {
          headers: {
            Cookie: `session_id=${this.sessionId}`,
          },
        }
      );

      if (response.data.result) {
        logger.info(`Ticket created in Odoo: ${response.data.result}`);
        return response.data.result; // Returns Odoo ticket ID
      }

      throw new Error('Failed to create ticket in Odoo');
    } catch (error: any) {
      logger.error('Odoo create ticket error:', error.message);
      throw error;
    }
  }

  async syncCustomer(customerData: any) {
    try {
      if (!this.sessionId) {
        await this.authenticate();
      }

      // Check if customer exists
      const searchResponse = await axios.post(
        `${ODOO_URL}/web/dataset/call_kw`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'res.partner',
            method: 'search',
            args: [[['phone', '=', customerData.phone]]],
            kwargs: {},
          },
        },
        {
          headers: {
            Cookie: `session_id=${this.sessionId}`,
          },
        }
      );

      // If customer exists, return ID
      if (searchResponse.data.result && searchResponse.data.result.length > 0) {
        return searchResponse.data.result[0];
      }

      // Create new customer
      const createResponse = await axios.post(
        `${ODOO_URL}/web/dataset/call_kw`,
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'res.partner',
            method: 'create',
            args: [
              {
                name: customerData.name,
                phone: customerData.phone,
                email: customerData.email,
                company_name: customerData.company,
              },
            ],
            kwargs: {},
          },
        },
        {
          headers: {
            Cookie: `session_id=${this.sessionId}`,
          },
        }
      );

      if (createResponse.data.result) {
        logger.info(`Customer synced to Odoo: ${createResponse.data.result}`);
        return createResponse.data.result;
      }

      throw new Error('Failed to sync customer to Odoo');
    } catch (error: any) {
      logger.error('Odoo sync customer error:', error.message);
      throw error;
    }
  }
}

export default new OdooService();