import express, { Application } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

// Import routes
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import leadRoutes from './routes/leadRoutes';
import ticketRoutes from './routes/ticketRoutes';
import conversationRoutes from './routes/conversationRoutes';
import knowledgeBaseRoutes from './routes/knowledgeBaseRoutes';
import whatsappRoutes from './routes/whatsappRoutes';
import widgetRoutes from './routes/widgetRoutes'; // <-- new route

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import logger from './utils/logger';

// WebSocket
import websocketService from './services/websocketService';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server for WebSocket integration
const httpServer = createServer(app);

// Initialize WebSocket
websocketService.initialize(httpServer);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));

// 👉 Your new middleware
app.use(express.static('public')); // Serve static files

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'AI CRM System API',
    status: 'running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      leads: '/api/leads',
      tickets: '/api/tickets',
      conversations: '/api/conversations',
      knowledge: '/api/knowledge',
      whatsapp: '/api/whatsapp',
      widget: '/api/widget', // <-- new route
    },
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/knowledge', knowledgeBaseRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/widget', widgetRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Global Error Handler
app.use(errorHandler);

// Start Server
httpServer.listen(PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 WhatsApp Webhook: http://localhost:${PORT}/api/whatsapp/webhook`);
  console.log(`🔌 WebSocket server ready`);
});

export default app;
