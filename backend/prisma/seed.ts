import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredEmail = process.env.INITIAL_ADMIN_EMAIL;
  const configuredPassword = process.env.INITIAL_ADMIN_PASSWORD;

  if (isProduction && (!configuredEmail || !configuredPassword)) {
    throw new Error(
      'INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be set before seeding in production.',
    );
  }

  const email = (configuredEmail || 'admin@eletrobomba.local').trim().toLowerCase();
  const name = (process.env.INITIAL_ADMIN_NAME || 'Administrador Eletrobomba').trim();
  const password = configuredPassword || 'ChangeMe123!';

  if (isProduction && password.length < 12) {
    throw new Error('INITIAL_ADMIN_PASSWORD must contain at least 12 characters in production.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const adminUser = await prisma.user.upsert({
    where: { email },
    update: { name, role: Role.ADMIN, isActive: true },
    create: { name, email, passwordHash, role: Role.ADMIN, isActive: true },
  });

  const existingSettings = await prisma.companySettings.findFirst();
  if (!existingSettings) {
    await prisma.companySettings.create({
      data: {
        cnpj: '38.585.501/0001-87',
        address: 'Av. José Amâncio Landriand - Liberdade - 629 - Liberdade',
        cep: '58660-000',
        phone: '(83) 3326-6362',
        technicalResponsible: 'Cristiena Barbosa Santos',
        city: 'Campina Grande',
        updatedById: adminUser.id,
      },
    });
  }

  console.log(`Seeded initial admin user: ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
