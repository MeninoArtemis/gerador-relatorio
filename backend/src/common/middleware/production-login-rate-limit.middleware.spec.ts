import { NextFunction, Request, Response } from 'express';
import { ProductionLoginRateLimitMiddleware } from './production-login-rate-limit.middleware';

describe('ProductionLoginRateLimitMiddleware', () => {
  const createMockReq = (path: string, ip: string): Request =>
    ({
      method: 'POST',
      path,
      originalUrl: path,
      ip,
      socket: { remoteAddress: ip },
    }) as unknown as Request;

  const createMockRes = () => {
    const headers: Record<string, unknown> = {};
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const setHeader = jest.fn((key: string, value: unknown) => {
      headers[key] = value;
    });
    const res = {
      status,
      json,
      setHeader,
    } as unknown as Response;
    return { res, status, json, setHeader, headers };
  };

  it('normalizes trailing slashes and case so /api/v1/auth/LOGIN/ shares the same bucket and rate limits the 6th attempt', () => {
    const ip = '198.51.100.42';

    for (let i = 0; i < 3; i += 1) {
      const next = jest.fn() as unknown as NextFunction;
      const { res, status } = createMockRes();
      ProductionLoginRateLimitMiddleware.handle(createMockReq('/api/v1/auth/login', ip), res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(status).not.toHaveBeenCalled();
    }

    for (let i = 0; i < 2; i += 1) {
      const next = jest.fn() as unknown as NextFunction;
      const { res, status } = createMockRes();
      ProductionLoginRateLimitMiddleware.handle(createMockReq('/api/v1/auth/LOGIN/', ip), res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(status).not.toHaveBeenCalled();
    }

    const sixthNext = jest.fn() as unknown as NextFunction;
    const { res, status, json, setHeader } = createMockRes();
    ProductionLoginRateLimitMiddleware.handle(createMockReq('/api/v1/auth/LOGIN/', ip), res, sixthNext);

    expect(sixthNext).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(429);
    expect(setHeader).toHaveBeenCalledWith('Retry-After', expect.any(Number));
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 429,
        code: 'LOGIN_RATE_LIMITED',
      }),
    );
  });
});
