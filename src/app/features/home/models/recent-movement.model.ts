export interface RecentMovement {
  id: number;
  productId: number;
  productName: string;
  change: number;
  /** Nulo nas movimentações anteriores à gravação do nome. */
  userName: string | null;
  createdAt: string;
}
