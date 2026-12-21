import * as fs from 'fs';
import * as path from 'path';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { json, urlencoded } from 'express';
import * as request from 'supertest';
import { configureApp } from '../src/app.bootstrap';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

const DEFAULT_TEST_DATABASE_URL =
  'postgresql://reports:reports_test_password@localhost:5433/reports_db_test?schema=public';

export const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export const INVALID_SVG_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg==';

function loadEnvFileIfPresent(): void {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export function configureTestEnv(): void {
  loadEnvFileIfPresent();
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-for-e2e-suite-only-123456';
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL;
}

configureTestEnv();

export interface E2eAppContext {
  app: INestApplication;
  prisma: PrismaService;
}

export async function createE2eApp(): Promise<E2eAppContext> {
  configureTestEnv();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication({ bodyParser: false });
  app.use(json({ limit: '27mb' }));
  app.use(urlencoded({ extended: true, limit: '27mb' }));
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  return { app, prisma };
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$transaction([
    prisma.rewindReportItem.deleteMany(),
    prisma.rewindReport.deleteMany(),
    prisma.companySettings.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.userSession.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export interface SeedUserOverrides {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
  isActive?: boolean;
}

export interface SeededAuthResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    isActive: boolean;
  };
  password: string;
  accessToken: string;
  expiresAt: string;
}

export async function seedUserAndLogin(
  app: INestApplication,
  prisma: PrismaService,
  overrides: SeedUserOverrides = {},
): Promise<SeededAuthResult> {
  const name = overrides.name ?? 'Admin E2E';
  const email = (overrides.email ?? 'admin@e2e.local').trim().toLowerCase();
  const password = overrides.password ?? 'StrongPass123!';
  const role = overrides.role ?? Role.ADMIN;
  const isActive = overrides.isActive ?? true;

  const passwordHash = await bcrypt.hash(password, 4);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      isActive,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  const loginResponse = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(200);

  return {
    user,
    password,
    accessToken: loginResponse.body.accessToken,
    expiresAt: loginResponse.body.expiresAt,
  };
}
