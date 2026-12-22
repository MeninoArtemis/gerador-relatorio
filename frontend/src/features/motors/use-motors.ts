'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type {
  MotorFilters,
  MotorWindingRecord,
  SaveMotorInput,
} from '@/types/contracts';

export function motorsListQueryKey(filters?: MotorFilters) {
  return ['motors', filters ?? {}] as const;
}

export function motorDetailQueryKey(id: string) {
  return ['motors', 'detail', id] as const;
}

function buildMotorsQueryString(filters?: MotorFilters): string {
  if (!filters) return '';
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.brand?.trim()) params.set('brand', filters.brand.trim());
  if (filters.cv?.trim()) params.set('cv', filters.cv.trim());
  if (filters.volts?.trim()) params.set('volts', filters.volts.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useMotors(filters?: MotorFilters) {
  return useQuery({
    queryKey: motorsListQueryKey(filters),
    queryFn: () =>
      apiFetch<MotorWindingRecord[]>(`motors${buildMotorsQueryString(filters)}`),
  });
}

export function useMotor(id?: string) {
  return useQuery({
    queryKey: motorDetailQueryKey(id ?? ''),
    queryFn: () => apiFetch<MotorWindingRecord>(`motors/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateMotor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveMotorInput) =>
      apiFetch<MotorWindingRecord>('motors', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['motors'] });
      queryClient.setQueryData(motorDetailQueryKey(created.id), created);
    },
  });
}

export function useUpdateMotor(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<SaveMotorInput>) =>
      apiFetch<MotorWindingRecord>(`motors/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['motors'] });
      queryClient.setQueryData(motorDetailQueryKey(updated.id), updated);
    },
  });
}

export function useDuplicateMotor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<MotorWindingRecord>(`motors/${id}/duplicate`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['motors'] });
    },
  });
}

export function useDeleteMotor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deleted: true; id: string }>(`motors/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['motors'] });
    },
  });
}
