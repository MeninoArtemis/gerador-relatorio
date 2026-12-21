'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type {
  ReportStatus,
  RewindReport,
  SaveReportInput,
} from '@/types/contracts';

export interface ReportsFilters {
  search?: string;
  status?: ReportStatus | '';
  from?: string;
  to?: string;
}

export function reportsListQueryKey(filters?: ReportsFilters) {
  return ['reports', filters ?? {}] as const;
}

export function reportDetailQueryKey(id: string) {
  return ['reports', 'detail', id] as const;
}

function buildReportsQueryString(filters?: ReportsFilters): string {
  if (!filters) return '';
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status) params.set('status', filters.status);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useReports(filters?: ReportsFilters) {
  return useQuery({
    queryKey: reportsListQueryKey(filters),
    queryFn: () =>
      apiFetch<RewindReport[]>(
        `reports${buildReportsQueryString(filters)}`,
      ),
  });
}

export function useReport(id?: string) {
  return useQuery({
    queryKey: reportDetailQueryKey(id ?? ''),
    queryFn: () => apiFetch<RewindReport>(`reports/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveReportInput) =>
      apiFetch<RewindReport>('reports', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.setQueryData(reportDetailQueryKey(created.id), created);
    },
  });
}

export function useUpdateReport(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<SaveReportInput>) =>
      apiFetch<RewindReport>(`reports/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.setQueryData(reportDetailQueryKey(updated.id), updated);
    },
  });
}

export function useDuplicateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<RewindReport>(`reports/${id}/duplicate`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useDeleteReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deleted: true; id: string }>(`reports/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
