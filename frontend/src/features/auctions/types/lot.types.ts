// Mirrors backend/Models/Lot.cs (camelCase JSON).
export interface Lot {
  lotId: number;
  auctionId: number;
  lotNumber: number;
  vehicleId: number;
  vehicleLabel: string;
  make: string;
  model: string;
  manufactureYear: number;
  startingPrice: number;
  reservePrice: number | null;
  minimumIncrement: number;
  biddingStartsAt: string;
  biddingEndsAt: string;
  // Computed by fn_lot_current_status: Scheduled | Open | Closed | Withdrawn
  status: string;
}

// Mirrors backend/DTOs/CreateLotRequest.cs.
export interface CreateLotInput {
  vehicleId: number;
  lotNumber: number;
  startingPrice: number;
  reservePrice: number | null;
  minimumIncrement: number;
  biddingStartsAt: string;
  biddingEndsAt: string;
}
