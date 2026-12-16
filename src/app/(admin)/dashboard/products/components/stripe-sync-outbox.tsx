'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { RefreshCwIcon } from 'lucide-react';

import { retryStripeSyncOperation } from '@/actions/stripe-sync';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/toast';

export type StripeSyncOutboxItem = {
  id: string;
  productId: string;
  operation: 'SYNC' | 'ARCHIVE';
  status: 'PENDING' | 'DONE' | 'FAILED';
  attempts: number;
  lastError: string | null;
};

const operationLabels: Record<StripeSyncOutboxItem['operation'], string> = {
  SYNC: 'Sincronizar',
  ARCHIVE: 'Arquivar',
};

const statusLabels: Record<StripeSyncOutboxItem['status'], string> = {
  PENDING: 'Pendente',
  DONE: 'Concluída',
  FAILED: 'Falhou',
};

const StripeSyncOutbox = ({ items }: { items: StripeSyncOutboxItem[] }) => {
  const router = useRouter();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  if (items.length === 0) {
    return null;
  }

  const handleRetry = async (id: string) => {
    setRetryingId(id);

    try {
      const result = await retryStripeSyncOperation(id);

      toast.add({
        title: result.success ? 'Sincronização reprocessada' : 'Falha na sincronização',
        description: result.message,
        type: result.success ? 'success' : 'error',
        timeout: 5000,
      });

      router.refresh();
    } catch (error) {
      console.error('[products] failed to retry Stripe sync', error);
      toast.add({
        title: 'Falha na sincronização',
        description: 'Não foi possível reprocessar a sincronização.',
        type: 'error',
        timeout: 5000,
      });
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <Card className="mt-4 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">Sincronizações com o Stripe pendentes</h2>
        <p className="text-muted-foreground text-xs">
          Operações com falha são repetidas automaticamente pelo cron; você também pode tentar
          novamente agora.
        </p>
      </div>

      <ul className="mt-3 flex flex-col gap-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
          >
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-medium">{operationLabels[item.operation]}</span>
                <Badge variant={item.status === 'FAILED' ? 'destructive' : 'secondary'}>
                  {statusLabels[item.status]}
                </Badge>
                <span className="text-muted-foreground text-xs">tentativas: {item.attempts}</span>
              </div>
              <span className="text-muted-foreground text-xs">produto: {item.productId}</span>
              {item.lastError && <span className="text-destructive text-xs">{item.lastError}</span>}
            </div>

            <Button
              size="sm"
              variant="outline"
              disabled={retryingId === item.id}
              onClick={() => handleRetry(item.id)}
            >
              <RefreshCwIcon />
              {retryingId === item.id ? 'Reprocessando...' : 'Tentar novamente'}
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default StripeSyncOutbox;
