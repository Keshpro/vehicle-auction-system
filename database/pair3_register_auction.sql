USE vehicle_auction_dev;

-- auction_participations already has UNIQUE (auction_id, bidder_id) in 01_schema.sql,
-- so no extra key is needed. bidder_id references bidder_profiles(user_id).

DROP PROCEDURE IF EXISTS sp_register_for_auction;

DELIMITER $$

-- PROCEDURE: bidder කෙනෙක් Scheduled auction එකකට register කරන්න
CREATE PROCEDURE sp_register_for_auction(IN p_auction_id INT, IN p_user_id INT)
BEGIN
  DECLARE v_auction_status VARCHAR(20);
  DECLARE v_auction_ends DATETIME;
  DECLARE v_account_status VARCHAR(20);
  DECLARE v_approval_status VARCHAR(20);
  DECLARE v_existing INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- Lock the auction so its status can't change while registering.
  SELECT status INTO v_auction_status
  FROM auctions WHERE auction_id = p_auction_id FOR UPDATE;

  IF v_auction_status IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Auction not found';
  END IF;

  IF v_auction_status <> 'Scheduled' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Registration is only open for Scheduled auctions';
  END IF;

  -- Server-side rule: no registering once the auction's end time has passed.
  -- The UI also hides Register for ended auctions, but the API must not rely on that.
  -- The auction row is already locked by the SELECT ... FOR UPDATE above.
  SELECT ends_at INTO v_auction_ends
  FROM auctions WHERE auction_id = p_auction_id;

  IF v_auction_ends <= NOW() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Auction has already ended';
  END IF;

  -- Same eligibility rule the bidding code uses: Active user + Approved bidder profile.
  SELECT u.account_status, bp.approval_status
    INTO v_account_status, v_approval_status
  FROM users u
  LEFT JOIN bidder_profiles bp ON bp.user_id = u.user_id
  WHERE u.user_id = p_user_id;

  IF v_account_status IS NULL OR v_account_status <> 'Active'
     OR v_approval_status IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bidder account is not active';
  END IF;

  IF v_approval_status <> 'Approved' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bidder account is not approved yet';
  END IF;

  SELECT COUNT(*) INTO v_existing
  FROM auction_participations
  WHERE auction_id = p_auction_id AND bidder_id = p_user_id;

  IF v_existing > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'You are already registered for this auction';
  END IF;

  INSERT INTO auction_participations (auction_id, bidder_id, status)
  VALUES (p_auction_id, p_user_id, 'Registered');

  INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, details)
  VALUES (p_user_id, 'REGISTER_AUCTION', 'auction', p_auction_id, 'Bidder registered');

  COMMIT;
END$$

DELIMITER ;
