USE vehicle_auction_dev;

DROP TRIGGER IF EXISTS trg_lot_before_update;

DELIMITER $$

-- TRIGGER: validation when a lot is updated.
-- Lot statuses (chk_lot_status): 'Scheduled', 'Open', 'Closed', 'Withdrawn'.
-- A lot is withdrawn by setting vehicle_lots.status = 'Withdrawn' (sp_withdraw_lot),
-- which is what fn_lot_current_status checks.
CREATE TRIGGER trg_lot_before_update
BEFORE UPDATE ON vehicle_lots
FOR EACH ROW
BEGIN
  -- (a) A withdrawn lot is final: no edits and no reactivation.
  -- Only OLD.status is checked, so sp_withdraw_lot (Scheduled/Open -> Withdrawn)
  -- is still allowed.
  IF OLD.status = 'Withdrawn' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Withdrawn lots cannot be modified';
  END IF;

  -- (b) The new values must still be a valid lot.
  IF NEW.starting_price <= 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Starting price must be greater than 0';
  END IF;

  IF NEW.reserve_price IS NOT NULL AND NEW.reserve_price < NEW.starting_price THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Reserve price cannot be below the starting price';
  END IF;

  IF NEW.bidding_ends_at <= NEW.bidding_starts_at THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Bidding end time must be after the bidding start time';
  END IF;
END$$

DELIMITER ;
