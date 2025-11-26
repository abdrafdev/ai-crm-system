import { config } from 'dotenv';
import { resolve } from 'path';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// Load .env from backend root
config({ path: resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

// FAQ data
const faqs = [
  {
    question: 'What are your business hours?',
    answer: 'We are available 24/7 through our AI assistant. Our human team is available Monday-Friday, 9 AM - 6 PM.',
    category: 'general',
    language: 'en',
  },
  {
    question: 'How can I contact support?',
    answer: 'You can contact support via WhatsApp, our website chat, or email at support@example.com.',
    category: 'support',
    language: 'en',
  },
  {
    question: 'What products do you offer?',
    answer: 'We offer a range of AI-powered CRM solutions including lead management, ticket systems, and automated customer engagement.',
    category: 'sales',
    language: 'en',
  },
  {
    question: 'How much does it cost?',
    answer: 'Our pricing starts at $99/month for the basic plan. Contact our sales team for enterprise pricing.',
    category: 'sales',
    language: 'en',
  },
  {
    question: 'Do you offer a free trial?',
    answer: 'Yes! We offer a 14-day free trial with full access to all features. No credit card required.',
    category: 'sales',
    language: 'en',
  },
];

async function main() {
  console.log('🌱 Starting seed...');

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

  // Insert all FAQs at once, skipping duplicates
  await prisma.knowledgeBase.createMany({
    data: faqs,
    skipDuplicates: true,
  });
  console.log('✅ All FAQs created');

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
