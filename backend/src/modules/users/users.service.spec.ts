import { HttpStatus } from '@nestjs/common';
import { Role } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    userSession: {
      updateMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      userSession: {
        updateMany: jest.fn(),
      },
      $transaction: jest.fn((fn) => fn(prisma)),
    };

    service = new UsersService(prisma as unknown as PrismaService);
  });

  it('blocks deactivating the last active ADMIN with 409 LAST_ADMIN_PROTECTED', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      name: 'Admin One',
      email: 'admin1@factory.local',
      role: Role.ADMIN,
      isActive: true,
    });
    prisma.user.count.mockResolvedValue(0);

    let caught: unknown;
    try {
      await service.update('admin-1', { isActive: false });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(DomainException);
    expect((caught as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
    expect((caught as DomainException).code).toBe('LAST_ADMIN_PROTECTED');
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.userSession.updateMany).not.toHaveBeenCalled();
  });

  it('blocks demoting the last active ADMIN to OPERATOR with 409 LAST_ADMIN_PROTECTED', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      name: 'Admin One',
      email: 'admin1@factory.local',
      role: Role.ADMIN,
      isActive: true,
    });
    prisma.user.count.mockResolvedValue(0);

    let caught: unknown;
    try {
      await service.update('admin-1', { role: Role.OPERATOR });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(DomainException);
    expect((caught as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
    expect((caught as DomainException).code).toBe('LAST_ADMIN_PROTECTED');
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.userSession.updateMany).not.toHaveBeenCalled();
  });

  it('allows deactivating an ADMIN when another active ADMIN exists and revokes sessions', async () => {
    const now = new Date('2026-12-21T12:00:00.000Z');
    prisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      name: 'Admin One',
      email: 'admin1@factory.local',
      role: Role.ADMIN,
      isActive: true,
    });
    prisma.user.count.mockResolvedValue(1);
    prisma.user.update.mockResolvedValue({
      id: 'admin-1',
      name: 'Admin One',
      email: 'admin1@factory.local',
      role: Role.ADMIN,
      isActive: false,
      createdAt: now,
      updatedAt: now,
    });
    prisma.userSession.updateMany.mockResolvedValue({ count: 2 });

    const updated = await service.update('admin-1', { isActive: false });

    expect(prisma.user.count).toHaveBeenCalledWith({
      where: {
        id: { not: 'admin-1' },
        role: Role.ADMIN,
        isActive: true,
      },
    });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'admin-1' },
        data: { isActive: false },
      }),
    );
    expect(prisma.userSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 'admin-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(updated.isActive).toBe(false);
    expect(updated.role).toBe(Role.ADMIN);
  });
});
