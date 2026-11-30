import type { Participant } from '../types/registration.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';

// Prefer the server's { message } over a generic message.
async function errorFrom(res: Response, fallback: string): Promise<Error> {
  let msg = `${fallback} (${res.status})`;
  try {
    const data = await res.json();
    if (data?.message) msg = data.message;
  } catch {
    /* ignore */
  }
  return new Error(msg);
}

export async function registerForAuction(auctionId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/register`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) throw await errorFrom(res, 'Failed to register for auction');
}

export async function getRegistration(auctionId: number): Promise<boolean> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/registration`, {
    credentials: 'include',
  });
  if (!res.ok) throw await errorFrom(res, 'Failed to load registration');
  const data: { registered: boolean } = await res.json();
  return data.registered;
}

export async function getParticipants(auctionId: number): Promise<Participant[]> {
  const res = await fetch(`${API_BASE}/auctions/${auctionId}/participants`, {
    credentials: 'include',
  });
  if (!res.ok) throw await errorFrom(res, 'Failed to load registered bidders');
  return res.json();
}
