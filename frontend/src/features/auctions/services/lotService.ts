import type { CreateLotInput, Lot } from '../types/lot.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';

// Prefer the server's { message } (or validation errors) over a generic message.
async function errorFrom(res: Response, fallback: string): Promise<Error> {
  let msg = `${fallback} (${res.status})`;
  try {
    const data = await res.json();
    if (data?.message) msg = data.message;
    else if (data?.errors) msg = Object.values(data.errors).flat().join(' ');
  } catch {
    /* ignore */
  }
  return new Error(msg);
}

export async function getLots(auctionId: number): Promise<Lot[]> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/lots`, { credentials: 'include' });
  if (!res.ok) throw await errorFrom(res, 'Failed to load lots');
  return res.json();
}

export async function createLot(auctionId: number, input: CreateLotInput): Promise<Lot> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/lots`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await errorFrom(res, 'Failed to create lot');
  return res.json();
}

export async function withdrawLot(lotId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/lots/${lotId}/withdraw`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) throw await errorFrom(res, 'Failed to withdraw lot');
}
