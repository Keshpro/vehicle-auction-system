import { useEffect, useState } from 'react';
import type { Participant } from '../types/registration.types';
import { getParticipants } from '../services/registrationService';

const RED = '#dc2626';
const card = {
  border: '1px solid #ddd',
  borderRadius: 8,
  padding: 16,
  marginTop: 16,
  background: '#fff',
};
const th = { textAlign: 'left' as const, padding: '8px 6px', borderBottom: '2px solid #ddd', whiteSpace: 'nowrap' as const };
const td = { padding: '8px 6px', borderBottom: '1px solid #eee' };
const retryBtn = {
  padding: '8px 16px',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  background: '#fff',
  color: RED,
  border: `1px solid ${RED}`,
};

export default function ParticipantsSection({ auctionId }: { auctionId: number }) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    getParticipants(auctionId)
      .then((data) => !ignore && setParticipants(data))
      .catch((e: Error) => !ignore && setError(e.message))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [auctionId, reloadKey]);

  return (
    <div style={card}>
      <h2 style={{ marginTop: 0 }}>Registered bidders</h2>
      {loading ? (
        <p>Loading registered bidders...</p>
      ) : error ? (
        <div>
          <p style={{ color: 'red' }}>{error}</p>
          <button type="button" style={retryBtn} onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
        </div>
      ) : participants.length === 0 ? (
        <p>No registered bidders yet</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                <th style={th}>Name</th>
                <th style={th}>Email</th>
                <th style={th}>Registered at</th>
                <th style={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p.userId}>
                  <td style={td}>{p.fullName}</td>
                  <td style={td}>{p.email}</td>
                  <td style={td}>{new Date(p.registeredAt).toLocaleString()}</td>
                  <td style={td}>{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
