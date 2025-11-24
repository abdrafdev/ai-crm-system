import prisma from '../src/config/database';

async function createTestData() {
  console.log('🌱 Creating test data...');

  // Get admin user
  const admin = await prisma.user.findUnique({
    where: { email: 'admin@aicrm.com' },
  });

  if (!admin) {
    console.log('❌ Admin user not found. Run seed first.');
    return;
  }

  // Create test leads
  const lead1 = await prisma.lead.create({
    data: {
      name: 'John Doe',
      phone: '+1234567890',
      email: 'john@example.com',
      company: 'Tech Corp',
      score: 'HIGH',
      interest: 'enterprise',
      budget: 15000,
      urgency: 'immediate',
      source: 'whatsapp',
      status: 'NEW',
      assignedTo: admin.id,
    },
  });

  console.log('✅ Test lead created:', lead1.name);

  // Create test ticket
  const ticket1 = await prisma.ticket.create({
    data: {
      customerName: 'Jane Smith',
      phone: '+0987654321',
      email: 'jane@example.com',
      issue: 'Cannot login to account',
      description: 'Getting error when trying to login',
      priority: 'HIGH',
      category: 'technical',
      status: 'OPEN',
      assignedTo: admin.id,
    },
  });

  console.log('✅ Test ticket created:', ticket1.issue);

  // Create test conversation with messages
  const conversation = await prisma.conversation.create({
    data: {
      customerPhone: '+1234567890',
      customerName: 'John Doe',
      channel: 'whatsapp',
      language: 'en',
      status: 'ACTIVE',
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conversation.id,
        phone: '+1234567890',
        senderType: 'customer',
        message: 'Hello, I need help',
        channel: 'whatsapp',
        language: 'en',
      },
      {
        conversationId: conversation.id,
        phone: '+1234567890',
        senderType: 'ai',
        message: 'Hello! How can I assist you today?',
        channel: 'whatsapp',
        language: 'en',
      },
    ],
  });

  console.log('✅ Test conversation created');

  console.log('🎉 Test data created successfully!');
}

createTestData()
  .catch((e) => {
    console.error('❌ Error creating test data:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
