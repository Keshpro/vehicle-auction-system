USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_withdraw_lot;

DELIMITER $$

-- PROCEDURE: lot එකක් withdraw කරන්න (Scheduled/Open -> Withdrawn)
-- fn_lot_current_status returns 'Withdrawn' when vehicle_lots.status = 'Withdrawn'.
CREATE PROCEDURE sp_withdraw_lot(IN p_lot_id INT, IN p_actor INT)
BEGIN
  DECLARE v_lot_id INT;
  DECLARE v_status VARCHAR(20);
  DECLARE v_bids INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- Lock the lot row; bids lock the same row, so no bid can slip in after the check.
  SELECT lot_id INTO v_lot_id
  FROM vehicle_lots WHERE lot_id = p_lot_id FOR UPDATE;

  IF v_lot_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lot not found';
  END IF;

  SET v_status = fn_lot_current_status(p_lot_id);

  IF v_status = 'Withdrawn' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lot is already withdrawn';
  END IF;

  IF v_status = 'Closed' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Closed lots cannot be withdrawn';
  END IF;

  SELECT COUNT(*) INTO v_bids FROM bids WHERE lot_id = p_lot_id;

  IF v_bids > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lots with bids cannot be withdrawn';
  END IF;

  UPDATE vehicle_lots SET status = 'Withdrawn' WHERE lot_id = p_lot_id;

  INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, details)
  VALUES (p_actor, 'WITHDRAW_LOT', 'lot', p_lot_id,
          CONCAT(v_status, ' -> Withdrawn'));

  COMMIT;
END$$

DELIMITER ;
