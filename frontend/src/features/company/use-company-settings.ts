'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type {
  CompanySettings,
  UpdateCompanySettingsInput,
} from '@/types/contracts';

export const COMPANY_SETTINGS_QUERY_KEY = ['company-settings'] as const;

export function useCompanySettings() {
  return useQuery({
    queryKey: COMPANY_SETTINGS_QUERY_KEY,
    queryFn: () => apiFetch<CompanySettings>('company-settings'),
  });
}

export function useUpdateCompanySettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateCompanySettingsInput) =>
      apiFetch<CompanySettings>('company-settings', {
        method: 'PUT',
        body: payload,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(COMPANY_SETTINGS_QUERY_KEY, updated);
    },
  });
}
