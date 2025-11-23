import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env from backend root
config({ path: resolve(__dirname, '../.env') });

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');
  
  // Verify database connection
  console.log('📡 Connecting to database...');
  
  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@aicrm.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@aicrm.com',
      passwordHash: adminPassword,
      role: 'admin',
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create sales agent
  const salesPassword = await bcrypt.hash('sales123', 10);
  const sales = await prisma.user.upsert({
    where: { email: 'sales@aicrm.com' },
    update: {},
    create: {
      name: 'Sales Agent',
      email: 'sales@aicrm.com',
      passwordHash: salesPassword,
      role: 'sales',
    },
  });

  console.log('✅ Sales agent created:', sales.email);

  // Create support agent
  const supportPassword = await bcrypt.hash('support123', 10);
  const support = await prisma.user.upsert({
    where: { email: 'support@aicrm.com' },
    update: {},
    create: {
      name: 'Support Agent',
      email: 'support@aicrm.com',
      passwordHash: supportPassword,
      role: 'support',
    },
  });

  console.log('✅ Support agent created:', support.email);

  // Create sample FAQ
  await prisma.knowledgeBase.create({
    data: {
      question: 'What are your business hours?',
      answer: 'We are available 24/7 through our AI assistant.',
      category: 'general',
      language: 'en',
    },
  });

  console.log('✅ Sample FAQ created');

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });