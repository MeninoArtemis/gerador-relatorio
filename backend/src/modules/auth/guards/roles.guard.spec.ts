import { ExecutionContext, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const createContext = (role?: Role): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { userId: 'u1', sessionId: 's1', email: 'op@test.com', name: 'Op', role } : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when route has no @Roles metadata', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(Role.OPERATOR))).toBe(true);
  });

  it('allows access when user role is included in @Roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.ADMIN, Role.OPERATOR]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(Role.OPERATOR))).toBe(true);
  });

  it('throws 403 FORBIDDEN_ROLE when user role is not allowed', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.ADMIN]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    let thrown: unknown;
    try {
      guard.canActivate(createContext(Role.OPERATOR));
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(DomainException);
    const domainErr = thrown as DomainException;
    expect(domainErr.getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect(domainErr.code).toBe('FORBIDDEN_ROLE');
  });

  it('throws 403 FORBIDDEN_ROLE when user is missing on a role-protected route', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.ADMIN]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    let thrown: unknown;
    try {
      guard.canActivate(createContext(undefined));
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(DomainException);
    const domainErr = thrown as DomainException;
    expect(domainErr.getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect(domainErr.code).toBe('FORBIDDEN_ROLE');
  });
});
