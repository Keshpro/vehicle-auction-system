USE vehicle_auction_dev;

-- =====================================================================
-- Pair 03: auction and lot management - views and example queries
-- =====================================================================

-- 1) VIEW v_auction_overview
-- Demonstrates: LEFT JOIN + GROUP BY.
-- One row per auction. LEFT JOINs keep auctions with no lots or no
-- participants (their counts come out as 0). Joining both vehicle_lots and
-- auction_participations makes one row per (lot x participant) pair, so the
-- counts use COUNT(DISTINCT ...) to avoid multiplying them.
-- A lot counts as active unless vehicle_lots.status = 'Withdrawn'
-- (the same column fn_lot_current_status and sp_withdraw_lot use).
CREATE OR REPLACE VIEW v_auction_overview AS
SELECT
    a.auction_id,
    a.title,
    a.status,
    a.starts_at,
    a.ends_at,
    COUNT(DISTINCT l.lot_id) AS total_lots,
    COUNT(DISTINCT CASE WHEN l.status <> 'Withdrawn' THEN l.lot_id END) AS active_lots,
    COUNT(DISTINCT ap.participation_id) AS participant_count
FROM auctions a
LEFT JOIN vehicle_lots l
       ON l.auction_id = a.auction_id
LEFT JOIN auction_participations ap
       ON ap.auction_id = a.auction_id
GROUP BY a.auction_id, a.title, a.status, a.starts_at, a.ends_at;


-- 2) Auctions that have no lots
-- Demonstrates: correlated subquery with NOT EXISTS.
-- For each auction, the inner query looks for any lot pointing at it;
-- the auction is kept only when none is found.
SELECT a.auction_id, a.title, a.status, a.starts_at, a.ends_at
FROM auctions a
WHERE NOT EXISTS (
    SELECT 1
    FROM vehicle_lots l
    WHERE l.auction_id = a.auction_id
)
ORDER BY a.auction_id;


-- 3) Auctions that have at least one registered participant
-- Demonstrates: LEFT JOIN + GROUP BY + HAVING.
-- The LEFT JOIN keeps every auction (those with no participants get a count
-- of 0); HAVING then filters the groups after COUNT() has been calculated,
-- which WHERE cannot do because WHERE runs before grouping.
SELECT a.auction_id, a.title, a.status,
       COUNT(ap.participation_id) AS participant_count
FROM auctions a
LEFT JOIN auction_participations ap
  ON ap.auction_id = a.auction_id
GROUP BY a.auction_id, a.title, a.status
HAVING COUNT(ap.participation_id) > 0
ORDER BY participant_count DESC, a.auction_id;
