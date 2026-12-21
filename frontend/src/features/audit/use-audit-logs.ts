'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { AuditLogEntry } from '@/types/contracts';

export function useAuditLogs(limit = 50) {
  return useQuery({
    queryKey: ['audit-logs', limit],
    queryFn: () => apiFetch<AuditLogEntry[]>(`audit-logs?limit=${limit}`),
  });
}
