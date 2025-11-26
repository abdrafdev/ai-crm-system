# 🤖 AI-Powered CRM & Support Automation System

A complete 24/7 AI-powered customer engagement and CRM automation system with WhatsApp integration, intelligent lead qualification, and automated support ticketing.

## 🎯 Features

- **Multi-Channel AI Chat**: WhatsApp, Website, Web App
- **AI Lead Qualification**: Auto-scoring and assignment
- **AI Support Ticketing**: Auto-categorization and prioritization
- **Multi-Language Support**: English, Arabic, Urdu, French, Spanish
- **Odoo CRM Integration**: Ready (to be implemented)
- **Real-time Analytics**: Comprehensive dashboard
- **Knowledge Base**: RAG-powered FAQ system

## 🛠️ Tech Stack

- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **AI**: OpenAI GPT-4
- **Authentication**: JWT
- **Messaging**: WhatsApp Cloud API
- **Language Detection**: franc-min

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis (for caching)
- OpenAI API Key
- WhatsApp Business API Account

## 🚀 Installation

### 1. Clone the repository
```bash
git clone https://github.com/yourusername/ai-crm-system.git
cd ai-crm-system/backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/ai_crm_db
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-your-openai-key
WHATSAPP_TOKEN=your-whatsapp-token
WHATSAPP_PHONE_ID=your-phone-id
WHATSAPP_VERIFY_TOKEN=your-verify-token
```

### 4. Setup database
```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed database
npm run seed
```

### 5. Start the server
```bash
# Development mode
npm run dev

# Production mode
npm run build
npm start
```

The server will run on `http://localhost:5000`

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/logout` - Logout

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get user by ID
- `PATCH /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)

### Leads
- `GET /api/leads` - Get all leads
- `POST /api/leads` - Create lead
- `GET /api/leads/:id` - Get lead by ID
- `PATCH /api/leads/:id` - Update lead
- `GET /api/leads/stats` - Get lead statistics

### Tickets
- `GET /api/tickets` - Get all tickets
- `POST /api/tickets` - Create ticket
- `GET /api/tickets/:id` - Get ticket by ID
- `PATCH /api/tickets/:id` - Update ticket
- `POST /api/tickets/:id/resolve` - Resolve ticket
- `GET /api/tickets/stats` - Get ticket statistics

### Conversations
- `GET /api/conversations` - Get all conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:id` - Get conversation by ID
- `POST /api/conversations/:id/close` - Close conversation
- `POST /api/conversations/message` - Create message
- `GET /api/conversations/stats` - Get conversation statistics

### Knowledge Base
- `GET /api/knowledge` - Get all knowledge
- `POST /api/knowledge` - Create knowledge (admin only)
- `GET /api/knowledge/search` - Search knowledge
- `PATCH /api/knowledge/:id` - Update knowledge
- `DELETE /api/knowledge/:id` - Delete knowledge

### WhatsApp
- `GET /api/whatsapp/webhook` - Webhook verification
- `POST /api/whatsapp/webhook` - Webhook handler
- `POST /api/whatsapp/send` - Send message

## 🔐 Default Credentials

After running seed:

- **Admin**: admin@aicrm.com / admin123
- **Sales**: sales@aicrm.com / sales123
- **Support**: support@aicrm.com / support123

## 🧪 Testing

Use the provided `.rest` files with VS Code REST Client extension:
```bash
test-day2.rest  # Auth and Users
test-day3.rest  # Leads, Tickets, Conversations
test-day4.rest  # Knowledge Base, WhatsApp
```

## 📱 WhatsApp Setup

1. Create a Meta Developer Account
2. Create WhatsApp Business App
3. Get credentials:
   - Phone Number ID
   - Access Token
   - Set Verify Token
4. Configure webhook: `https://yourdomain.com/api/whatsapp/webhook`
5. Subscribe to messages webhook

## 🗂️ Project Structure
```
backend/
├── src/
│   ├── config/         # Configuration files
│   ├── controllers/    # Route controllers
│   ├── middleware/     # Custom middleware
│   ├── models/         # Database models (Prisma)
│   ├── routes/         # API routes
│   ├── services/       # Business logic
│   ├── utils/          # Helper functions
│   └── server.ts       # Express server
├── prisma/
│   ├── schema.prisma   # Database schema
│   └── seed.ts         # Seed data
├── logs/               # Application logs
└── scripts/            # Utility scripts
```

## 🚀 Deployment

### Railway / Render

1. Connect GitHub repository
2. Set environment variables
3. Deploy

### VPS
```bash
# Build
npm run build

# Use PM2
pm2 start dist/server.js --name ai-crm

# Setup NGINX reverse proxy
# Configure SSL with Let's Encrypt
```

## 📊 Features Roadmap

- [x] Authentication & User Management
- [x] Lead Management with AI Scoring
- [x] Ticket Management with AI Prioritization
- [x] Conversation & Message Storage
- [x] AI Intent Classification
- [x] Multi-Language Support
- [x] WhatsApp Integration
- [x] Knowledge Base with RAG
- [ ] Odoo CRM Integration
- [ ] Email Gateway
- [ ] Web Chat Widget
- [ ] Admin Dashboard (Next.js)
- [ ] Analytics Dashboard
- [ ] Real-time WebSocket Chat
- [ ] File Upload Support

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## 📝 License

MIT License

## 👥 Authors

Liga Techs Development Team

## 📞 Support

For support, email support@ligatechs.com or join our Slack channel.