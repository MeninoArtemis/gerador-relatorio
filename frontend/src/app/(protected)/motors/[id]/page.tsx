'use client';

import { useParams } from 'next/navigation';
import { AlertCard } from '@/components/molecules/AlertCard';
import { MotorEditor } from '@/components/organisms/motors/MotorEditor';
import { useMotor } from '@/features/motors/use-motors';
import { translateApiError } from '@/lib/api-errors';

export default function EditMotorPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const motorQuery = useMotor(id);

  if (motorQuery.isLoading) {
    return <div className="card">Carregando ficha de motor...</div>;
  }

  if (motorQuery.isError || !motorQuery.data) {
    return (
      <AlertCard
        variant="danger"
        title={
          motorQuery.error
            ? translateApiError(motorQuery.error)
            : 'Ficha de motor não encontrada.'
        }
      />
    );
  }

  return <MotorEditor key={motorQuery.data.id} initialMotor={motorQuery.data} />;
}
