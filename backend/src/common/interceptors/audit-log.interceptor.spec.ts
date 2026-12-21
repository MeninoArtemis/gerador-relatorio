import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogInterceptor } from './audit-log.interceptor';

describe('AuditLogInterceptor', () => {
  const createContext = (overrides: {
    method?: string;
    path?: string;
    body?: Record<string, unknown>;
    params?: Record<string, string>;
    user?: { userId: string };
  }) => {
    const request = {
      method: overrides.method ?? 'POST',
      path: overrides.path ?? '/api/v1/reports',
      body: overrides.body ?? {},
      params: overrides.params ?? {},
      user: overrides.user,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  const createCallHandler = (result: unknown = { id: 'entity-1' }): CallHandler => ({
    handle: () => of(result),
  });

  let prisma: { auditLog: { create: jest.Mock } };
  let interceptor: AuditLogInterceptor;

  beforeEach(() => {
    prisma = {
      auditLog: {
        create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
      },
    };
    interceptor = new AuditLogInterceptor(prisma as unknown as PrismaService);
  });

  it('redacts secrets and summarizes base64 data URLs on POST /api/v1/reports while preserving regular fields', async () => {
    const context = createContext({
      method: 'POST',
      path: '/api/v1/reports',
      user: { userId: 'user-1' },
      body: {
        password: 'super-secret-password',
        photo1DataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        customer: 'Acme Ltda',
      },
    });

    const result = await lastValueFrom(
      interceptor.intercept(context, createCallHandler({ id: 'report-1' })),
    );

    expect(result).toEqual({ id: 'report-1' });
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'user-1',
        action: 'create',
        entity: 'reports',
        entityId: 'report-1',
        changes: {
          password: '[REDACTED]',
          photo1DataUrl: {
            omitted: true,
            mimeType: 'image/png',
            bytes: 8,
          },
          customer: 'Acme Ltda',
        },
      },
    });
  });

  it('summarizes base64 logoDataUrl on PUT /api/v1/company-settings', async () => {
    const context = createContext({
      method: 'PUT',
      path: '/api/v1/company-settings',
      user: { userId: 'admin-1' },
      body: {
        companyName: 'Eletrobomba',
        logoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      },
    });

    await lastValueFrom(
      interceptor.intercept(context, createCallHandler({ id: 'settings-1' })),
    );

    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'admin-1',
        action: 'update',
        entity: 'company-settings',
        entityId: 'settings-1',
        changes: {
          companyName: 'Eletrobomba',
          logoDataUrl: {
            omitted: true,
            mimeType: 'image/jpeg',
            bytes: 10,
          },
        },
      },
    });
  });

  it('summarizes non-base64 dataUrl keys and preserves empty string dataUrl values', async () => {
    const context = createContext({
      method: 'PUT',
      path: '/api/v1/company-settings',
      body: {
        logoDataUrl: 'not-a-base64-header',
        photo2DataUrl: '',
      },
    });

    await lastValueFrom(
      interceptor.intercept(context, createCallHandler({ id: 'settings-1' })),
    );

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        changes: {
          logoDataUrl: {
            omitted: true,
            length: 'not-a-base64-header'.length,
          },
          photo2DataUrl: '',
        },
      }),
    });
  });

  it('does not record auditLog for GET requests', async () => {
    const context = createContext({
      method: 'GET',
      path: '/api/v1/reports',
    });

    const result = await lastValueFrom(
      interceptor.intercept(context, createCallHandler([{ id: 'r1' }])),
    );

    expect(result).toEqual([{ id: 'r1' }]);
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('does not record auditLog for auth and health routes', async () => {
    const authContext = createContext({
      method: 'POST',
      path: '/api/v1/auth/login',
      body: { email: 'user@example.com', password: 'secret' },
    });
    const healthContext = createContext({
      method: 'POST',
      path: '/api/v1/health',
      body: { ping: true },
    });

    await lastValueFrom(interceptor.intercept(authContext, createCallHandler({ ok: true })));
    await lastValueFrom(interceptor.intercept(healthContext, createCallHandler({ ok: true })));

    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });
});
