'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { BackupPayload } from '@/types/contracts';

export function useExportBackup() {
  return useMutation({
    mutationFn: () => apiFetch<BackupPayload>('backups/export'),
  });
}

export function useImportBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BackupPayload) =>
      apiFetch<{ importedReports: number; updatedCompanySettings: boolean }>(
        'backups/import',
        {
          method: 'POST',
          body: payload,
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['company-settings'] });
    },
  });
}

export function useResetBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (confirmation: string) =>
      apiFetch<{ deletedReports: number }>('backups/reset', {
        method: 'POST',
        body: { confirmation },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
