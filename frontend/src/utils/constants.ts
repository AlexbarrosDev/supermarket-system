import type { ClientStatus, ProductStatus, SaleStatus } from '../models';

export type Status = ClientStatus | ProductStatus | SaleStatus;

export const STATUS_COLORS: Record<Status, 'success' | 'warning' | 'error' | 'info'> = {
  ACTIVE: 'success',
  INACTIVE: 'warning',
  BLOCKED: 'error',
  FINALIZED: 'info',
  CANCELED: 'error',
};
