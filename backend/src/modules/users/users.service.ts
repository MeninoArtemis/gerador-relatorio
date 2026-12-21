import { HttpStatus, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: USER_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new DomainException(
        HttpStatus.CONFLICT,
        'EMAIL_ALREADY_EXISTS',
        'A user with this email already exists.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    return this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash,
        role: dto.role ?? Role.OPERATOR,
        isActive: true,
      },
      select: USER_SELECT,
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing) {
        throw new DomainException(HttpStatus.NOT_FOUND, 'USER_NOT_FOUND', 'User not found.');
      }

      const nextIsActive = dto.isActive !== undefined ? dto.isActive : existing.isActive;
      const nextRole = dto.role !== undefined ? dto.role : existing.role;
      const isRemovingActiveAdmin =
        existing.role === Role.ADMIN &&
        existing.isActive &&
        (!nextIsActive || nextRole !== Role.ADMIN);

      if (isRemovingActiveAdmin) {
        const otherActiveAdmins = await tx.user.count({
          where: {
            id: { not: id },
            role: Role.ADMIN,
            isActive: true,
          },
        });
        if (otherActiveAdmins === 0) {
          throw new DomainException(
            HttpStatus.CONFLICT,
            'LAST_ADMIN_PROTECTED',
            'Cannot deactivate or demote the last active admin user.',
          );
        }
      }

      const data: {
        name?: string;
        passwordHash?: string;
        isActive?: boolean;
        role?: Role;
      } = {};
      if (dto.name !== undefined) {
        data.name = dto.name.trim();
      }
      if (dto.password !== undefined) {
        data.passwordHash = await bcrypt.hash(dto.password, 12);
      }
      if (dto.isActive !== undefined) {
        data.isActive = dto.isActive;
      }
      if (dto.role !== undefined) {
        data.role = dto.role;
      }

      const updated = await tx.user.update({
        where: { id },
        data,
        select: USER_SELECT,
      });

      if (dto.isActive === false || dto.password !== undefined) {
        await tx.userSession.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return updated;
    });
  }
}
