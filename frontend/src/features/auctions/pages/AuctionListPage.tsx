import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Auction } from '../types/auction.types';
import { cancelAuction, getAuctions, publishAuction } from '../services/auctionService';
import { getRegistration, registerForAuction } from '../services/registrationService';
import { useAuth } from '../../../context/AuthContext';

const STATUSES = ['', 'Draft', 'Scheduled', 'Live', 'Closed', 'Cancelled'];

export default function AuctionListPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const isAdmin = useLocation().pathname.startsWith('/admin');

  // Bidder registration (public list only).
  const { user } = useAuth();
  // Create / Publish / Cancel are admin-only controls.
  const canManage = user?.role === 'Admin';
  const showRegister = !isAdmin && user?.role === 'Bidder';
  const canRegister = (a: Auction) =>
    a.status === 'Scheduled' && new Date(a.endsAt).getTime() > Date.now();
  const [registered, setRegistered] = useState<Record<number, boolean>>({});
  const [registeringId, setRegisteringId] = useState<number | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);

  useEffect(() => {
    if (!showRegister) return;
    let ignore = false;
    const scheduled = auctions.filter((a) => a.status === 'Scheduled');
    Promise.all(
      scheduled.map((a) =>
        getRegistration(a.auctionId)
          .then((r) => [a.auctionId, r] as const)
          .catch(() => [a.auctionId, false] as const),
      ),
    ).then((entries) => {
      if (!ignore) setRegistered(Object.fromEntries(entries));
    });
    return () => {
      ignore = true;
    };
  }, [auctions, showRegister]);

  const onRegister = async (id: number) => {
    setRegisteringId(id);
    setRegisterError(null);
    try {
      await registerForAuction(id);
      setRegistered((r) => ({ ...r, [id]: true }));
    } catch (e) {
      setRegisterError((e as Error).message);
    } finally {
      setRegisteringId(null);
    }
  };

  useEffect(() => {
    setLoading(true);
    setError(null);
    getAuctions(status || undefined)
      .then(setAuctions)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [status, reloadKey]);

  const onPublish = async (id: number) => {
    setBusyId(id);
    setError(null);
    try {
      await publishAuction(id);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const onCancel = async (a: Auction) => {
    if (!window.confirm(`Cancel auction "${a.title}"? This cannot be undone.`)) return;
    setBusyId(a.auctionId);
    setError(null);
    try {
      await cancelAuction(a.auctionId);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const fmt = (d: string) => new Date(d).toLocaleString();
  const cell = { padding: '8px 12px', borderBottom: '1px solid #ddd', textAlign: 'left' as const };
  const btn = {
    padding: '8px 16px',
    border: '1px solid #bbb',
    borderRadius: 6,
    cursor: 'pointer',
    background: '#fff',
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Auctions</h1>
        {canManage && (
          <Link to="/admin/auctions/new" style={{ ...btn, background: '#dc2626', color: '#fff', textDecoration: 'none' }}>
            + Create Auction
          </Link>
        )}
      </div>
      <label>
        Status:{' '}
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s || 'All'}</option>
          ))}
        </select>
      </label>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {registerError && <p style={{ color: 'red' }}>{registerError}</p>}
      {!loading && !error && auctions.length === 0 && <p>No auctions found.</p>}

      {!loading && auctions.length > 0 && (
        <table style={{ marginTop: 16, borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              <th style={cell}>ID</th>
              <th style={cell}>Title</th>
              <th style={cell}>Starts</th>
              <th style={cell}>Ends</th>
              <th style={cell}>Status</th>
              <th style={cell}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {auctions.map((a) => (
              <tr key={a.auctionId}>
                <td style={cell}>{a.auctionId}</td>
                <td style={cell}>
                  <Link
                    to={isAdmin ? `/admin/auctions/${a.auctionId}` : `/auctions/${a.auctionId}`}
                    style={{ color: '#dc2626', fontWeight: 600 }}
                  >
                    {a.title} → View Auction
                  </Link>
                </td>
                <td style={cell}>{fmt(a.startsAt)}</td>
                <td style={cell}>{fmt(a.endsAt)}</td>
                <td style={cell}>{a.status}</td>
                <td style={cell}>
                  {canManage && a.status === 'Draft' && (
                    <button style={btn} disabled={busyId === a.auctionId} onClick={() => onPublish(a.auctionId)}>
                      {busyId === a.auctionId ? 'Publishing...' : 'Publish'}
                    </button>
                  )}
                  {canManage && (a.status === 'Draft' || a.status === 'Scheduled') && (
                    <button
                      style={{ ...btn, marginLeft: 8, color: '#dc2626', borderColor: '#dc2626' }}
                      disabled={busyId === a.auctionId}
                      onClick={() => onCancel(a)}
                    >
                      {busyId === a.auctionId ? 'Working...' : 'Cancel'}
                    </button>
                  )}
                  {showRegister && canRegister(a) && (
                    registered[a.auctionId] ? (
                      <span style={{ marginLeft: 8, color: '#16a34a', fontWeight: 600 }}>Registered</span>
                    ) : (
                      <button
                        style={{ ...btn, marginLeft: 8, background: '#dc2626', color: '#fff', border: 'none', fontWeight: 600 }}
                        disabled={registeringId !== null}
                        onClick={() => onRegister(a.auctionId)}
                      >
                        {registeringId === a.auctionId ? 'Registering...' : 'Register'}
                      </button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}