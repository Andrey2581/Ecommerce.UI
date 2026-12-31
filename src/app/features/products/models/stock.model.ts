// Mesmos limites da Products.API.
export const STOCK_REASON_MAX_LENGTH = 200;
export const STOCK_QUANTITY_MAX = 2_147_483_647;

export type StockMovementType = 'Entry' | 'Exit' | 'Adjustment';

export interface StockMovement {
  id: number;
  type: StockMovementType;
  change: number;
  balance: number;
  reason: string | null;
  userId: number | null;
  /** Nulo nas movimentações anteriores à gravação do nome. */
  userName: string | null;
  createdAt: string;
}

/** Em um ajuste, `quantity` é o saldo contado; em entrada e saída, é quanto entrou ou saiu. */
export interface StockMovementInput {
  type: StockMovementType;
  quantity: number;
  reason: string | null;
}
