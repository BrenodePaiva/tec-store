export type StripeSyncOperation = 'SYNC' | 'ARCHIVE';
export type StripeSyncStatus = 'PENDING' | 'DONE' | 'FAILED';

export type StripeSyncOutboxEntry = {
  id: string;
  productId: string;
  operation: StripeSyncOperation;
  status: StripeSyncStatus;
  attempts: number;
  lastError: string | null;
  nextAttemptAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export interface StripeSyncOutboxRepository {
  enqueue(input: {
    productId: string;
    operation: StripeSyncOperation;
  }): Promise<StripeSyncOutboxEntry>;
  findById(id: string): Promise<StripeSyncOutboxEntry | null>;
  findDue(input: {
    now: Date;
    limit: number;
    productId?: string;
  }): Promise<StripeSyncOutboxEntry[]>;
  listRecent(input?: { limit?: number }): Promise<StripeSyncOutboxEntry[]>;
  markDone(id: string): Promise<void>;
  markRetry(input: {
    id: string;
    status: 'PENDING' | 'FAILED';
    attempts: number;
    lastError: string;
    nextAttemptAt: Date;
  }): Promise<void>;
  resetForRetry(id: string, now: Date): Promise<boolean>;
}
