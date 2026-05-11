import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('StrongP@ss1', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@example.com',
      password: adminPassword,
      role: UserRole.ADMIN,
    },
  });

  // Create regular users
  const userPassword = await bcrypt.hash('StrongP@ss1', 10);
  const user1 = await prisma.user.upsert({
    where: { email: 'socheata@example.com' },
    update: {},
    create: {
      name: 'Socheata',
      email: 'socheata@example.com',
      password: userPassword,
      role: UserRole.USER,
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'dara@example.com' },
    update: {},
    create: {
      name: 'Dara',
      email: 'dara@example.com',
      password: userPassword,
      role: UserRole.USER,
    },
  });

  // Create sample payments
  await prisma.payment.createMany({
    data: [
      { userId: user1.id, amount: 49.99, currency: 'USD', status: 'COMPLETED' },
      { userId: user1.id, amount: 120.0, currency: 'USD', status: 'PENDING' },
      { userId: user2.id, amount: 75.5, currency: 'EUR', status: 'COMPLETED' },
      { userId: admin.id, amount: 200.0, currency: 'USD', status: 'REFUNDED' },
    ],
    skipDuplicates: true,
  });

  console.log('Seeding complete!');
  console.log(`  Admin: admin@example.com / StrongP@ss1`);
  console.log(`  User1: socheata@example.com / StrongP@ss1`);
  console.log(`  User2: dara@example.com / user123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
