import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Lot } from '../types/lot.types';
import { createLot, getLots, withdrawLot } from '../services/lotService';

type Field =
  | 'vehicleId'
  | 'lotNumber'
  | 'startingPrice'
  | 'reservePrice'
  | 'minimumIncrement'
  | 'biddingStartsAt'
  | 'biddingEndsAt';
type FormValues = Record<Field, string>;
type FieldErrors = Partial<Record<Field, string>>;

const EMPTY_FORM: FormValues = {
  vehicleId: '',
  lotNumber: '',
  startingPrice: '',
  reservePrice: '',
  minimumIncrement: '',
  biddingStartsAt: '',
  biddingEndsAt: '',
};
const ALL_TOUCHED = Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, true])) as Record<Field, boolean>;
const NONE_TOUCHED = Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, false])) as Record<Field, boolean>;

function validate(v: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  const isPositiveInt = (s: string) => /^\d+$/.test(s.trim()) && Number(s) > 0;

  if (!v.vehicleId.trim()) errors.vehicleId = 'Vehicle ID is required.';
  else if (!isPositiveInt(v.vehicleId)) errors.vehicleId = 'Vehicle ID must be a positive whole number.';

  if (!v.lotNumber.trim()) errors.lotNumber = 'Lot number is required.';
  else if (!isPositiveInt(v.lotNumber)) errors.lotNumber = 'Lot number must be a positive whole number.';

  const starting = Number(v.startingPrice);
  if (!v.startingPrice.trim()) errors.startingPrice = 'Starting price is required.';
  else if (Number.isNaN(starting) || starting <= 0) errors.startingPrice = 'Starting price must be greater than 0.';

  if (v.reservePrice.trim()) {
    const reserve = Number(v.reservePrice);
    if (Number.isNaN(reserve)) errors.reservePrice = 'Reserve price must be a number.';
    else if (!errors.startingPrice && reserve < starting)
      errors.reservePrice = 'Reserve price must be at least the starting price.';
  }

  const increment = Number(v.minimumIncrement);
  if (!v.minimumIncrement.trim()) errors.minimumIncrement = 'Minimum increment is required.';
  else if (Number.isNaN(increment) || increment <= 0)
    errors.minimumIncrement = 'Minimum increment must be greater than 0.';

  if (!v.biddingStartsAt) errors.biddingStartsAt = 'Bidding start time is required.';
  if (!v.biddingEndsAt) errors.biddingEndsAt = 'Bidding end time is required.';
  else if (v.biddingStartsAt && new Date(v.biddingEndsAt) <= new Date(v.biddingStartsAt))
    errors.biddingEndsAt = 'Bidding end time must be after the start time.';

  return errors;
}

const RED = '#dc2626';
const card = {
  border: '1px solid #ddd',
  borderRadius: 8,
  padding: 16,
  marginTop: 16,
  background: '#fff',
};
const field = {
  display: 'block',
  width: '100%',
  padding: 10,
  marginTop: 4,
  marginBottom: 16,
  border: '1px solid #bbb',
  borderRadius: 6,
  background: '#fff',
  boxSizing: 'border-box' as const,
};
const btnBase = {
  padding: '10px 20px',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
};
const secondaryBtn = { ...btnBase, background: '#fff', color: RED, border: `1px solid ${RED}` };
const th = { textAlign: 'left' as const, padding: '8px 6px', borderBottom: '2px solid #ddd', whiteSpace: 'nowrap' as const };
const td = { padding: '8px 6px', borderBottom: '1px solid #eee', whiteSpace: 'nowrap' as const };

const fmt = (d: string) => new Date(d).toLocaleString();
const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  auctionId: number;
  auctionStatus: string;
  // Called after a lot is created so the page can refresh the Lot summary.
  onLotCreated: () => void;
}

export default function LotsSection({ auctionId, auctionStatus, onLotCreated }: Props) {
  const [lots, setLots] = useState<Lot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [touched, setTouched] = useState<Record<Field, boolean>>(NONE_TOUCHED);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError(null);
    getLots(auctionId)
      .then((data) => !ignore && setLots(data))
      .catch((e: Error) => !ignore && setLoadError(e.message))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [auctionId, reloadKey]);

  const canAddLots = auctionStatus === 'Draft' || auctionStatus === 'Scheduled';

  const errors = validate(values);
  const isValid = Object.keys(errors).length === 0;
  const showError = (f: Field) => (touched[f] ? errors[f] : undefined);
  const set = (f: Field, value: string) => {
    setValues((v) => ({ ...v, [f]: value }));
    setTouched((t) => ({ ...t, [f]: true }));
  };

  const closeForm = () => {
    setShowForm(false);
    setValues(EMPTY_FORM);
    setTouched(NONE_TOUCHED);
    setSubmitError(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setTouched(ALL_TOUCHED);
    if (!isValid) return;

    setSaving(true);
    try {
      await createLot(auctionId, {
        vehicleId: Number(values.vehicleId),
        lotNumber: Number(values.lotNumber),
        startingPrice: Number(values.startingPrice),
        reservePrice: values.reservePrice.trim() ? Number(values.reservePrice) : null,
        minimumIncrement: Number(values.minimumIncrement),
        biddingStartsAt: values.biddingStartsAt,
        biddingEndsAt: values.biddingEndsAt,
      });
      closeForm();
      setReloadKey((k) => k + 1);
      onLotCreated();
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const onWithdraw = async (lot: Lot) => {
    if (!window.confirm(`Withdraw lot #${lot.lotNumber} (${lot.vehicleLabel})? This cannot be undone.`)) return;
    setWithdrawingId(lot.lotId);
    setWithdrawError(null);
    try {
      await withdrawLot(lot.lotId);
      setReloadKey((k) => k + 1);
      onLotCreated();
    } catch (err) {
      setWithdrawError((err as Error).message);
    } finally {
      setWithdrawingId(null);
    }
  };
  const canWithdraw = (lot: Lot) => lot.status !== 'Withdrawn' && lot.status !== 'Closed';

  const submitDisabled = saving || !isValid;
  const primaryBtn = {
    ...btnBase,
    background: RED,
    color: '#fff',
    border: 'none',
    ...(submitDisabled && { opacity: 0.5, cursor: 'not-allowed' }),
  };

  const input = (f: Field, label: string, type: string, extra?: { step?: string; min?: string }) => (
    <>
      <label>
        {label}
        <input
          style={showError(f) ? { ...field, marginBottom: 4, borderColor: 'red' } : field}
          type={type}
          value={values[f]}
          onChange={(e) => set(f, e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, [f]: true }))}
          {...extra}
        />
      </label>
      {showError(f) && <p style={{ color: 'red', marginTop: 0, marginBottom: 16 }}>{showError(f)}</p>}
    </>
  );

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <h2 style={{ margin: 0 }}>Lots</h2>
        {canAddLots && !showForm && (
          <button type="button" style={secondaryBtn} onClick={() => setShowForm(true)}>
            + Add lot
          </button>
        )}
      </div>

      {canAddLots && showForm && (
        <form onSubmit={onSubmit} noValidate style={{ marginTop: 16, paddingBottom: 16, borderBottom: '1px solid #ddd' }}>
          {input('vehicleId', 'Vehicle ID', 'number', { step: '1', min: '1' })}
          {input('lotNumber', 'Lot number', 'number', { step: '1', min: '1' })}
          {input('startingPrice', 'Starting price', 'number', { step: '0.01', min: '0' })}
          {input('reservePrice', 'Reserve price (optional)', 'number', { step: '0.01', min: '0' })}
          {input('minimumIncrement', 'Minimum increment', 'number', { step: '0.01', min: '0' })}
          {input('biddingStartsAt', 'Bidding starts at', 'datetime-local')}
          {input('biddingEndsAt', 'Bidding ends at', 'datetime-local')}

          {submitError && <p style={{ color: 'red' }}>{submitError}</p>}

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button type="submit" disabled={submitDisabled} style={primaryBtn}>
              {saving ? 'Saving...' : 'Add Lot'}
            </button>
            <button type="button" onClick={closeForm} style={secondaryBtn}>Cancel</button>
          </div>
        </form>
      )}

      {withdrawError && <p style={{ color: 'red' }}>{withdrawError}</p>}

      {loading ? (
        <p>Loading lots...</p>
      ) : loadError ? (
        <div>
          <p style={{ color: 'red' }}>{loadError}</p>
          <button type="button" style={secondaryBtn} onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
        </div>
      ) : lots.length === 0 ? (
        <p>No lots yet</p>
      ) : (
        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                <th style={th}>Lot #</th>
                <th style={th}>Vehicle</th>
                <th style={th}>Starting price</th>
                <th style={th}>Reserve</th>
                <th style={th}>Min increment</th>
                <th style={th}>Bidding starts</th>
                <th style={th}>Bidding ends</th>
                <th style={th}>Status</th>
                <th style={th}></th>
              </tr>
            </thead>
            <tbody>
              {lots.map((lot) => (
                <tr key={lot.lotId}>
                  <td style={td}>{lot.lotNumber}</td>
                  <td style={td}>{lot.vehicleLabel}</td>
                  <td style={td}>{money(lot.startingPrice)}</td>
                  <td style={td}>{lot.reservePrice == null ? '—' : money(lot.reservePrice)}</td>
                  <td style={td}>{money(lot.minimumIncrement)}</td>
                  <td style={td}>{fmt(lot.biddingStartsAt)}</td>
                  <td style={td}>{fmt(lot.biddingEndsAt)}</td>
                  <td style={td}>{lot.status}</td>
                  <td style={td}>
                    {canWithdraw(lot) && (
                      <button
                        type="button"
                        style={{ ...secondaryBtn, padding: '4px 10px', fontSize: 13 }}
                        disabled={withdrawingId !== null}
                        onClick={() => onWithdraw(lot)}
                      >
                        {withdrawingId === lot.lotId ? 'Withdrawing...' : 'Withdraw'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
