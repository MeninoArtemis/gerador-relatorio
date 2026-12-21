'use client';

import { useParams } from 'next/navigation';
import { AlertCard } from '@/components/molecules/AlertCard';
import { ReportEditor } from '@/components/organisms/reports/ReportEditor';
import { useReport } from '@/features/reports/use-reports';
import { translateApiError } from '@/lib/api-errors';

export default function EditReportPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const reportQuery = useReport(id);

  if (reportQuery.isLoading) {
    return <div className="card">Carregando relatório...</div>;
  }

  if (reportQuery.isError || !reportQuery.data) {
    return (
      <AlertCard
        variant="danger"
        title={
          reportQuery.error
            ? translateApiError(reportQuery.error)
            : 'Relatório não encontrado.'
        }
      />
    );
  }

  return <ReportEditor key={reportQuery.data.id} initialReport={reportQuery.data} />;
}
