USE vehicle_auction_dev;

DROP TRIGGER IF EXISTS trg_auction_before_update;
DROP FUNCTION IF EXISTS fn_auction_participant_count;

DELIMITER $$


CREATE TRIGGER trg_auction_before_update
BEFORE UPDATE ON auctions
FOR EACH ROW
BEGIN
 
  IF NEW.ends_at <= NEW.starts_at THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Auction end time must be after the start time';
  END IF;

  
  IF OLD.status = 'Cancelled' AND NEW.status <> 'Cancelled' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A cancelled auction cannot be reopened';
  END IF;


  IF OLD.status = 'Draft' AND NEW.status = 'Closed' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A Draft auction cannot be closed; publish it first';
  END IF;
END$$


CREATE FUNCTION fn_auction_participant_count(p_auction_id INT)
RETURNS INT
NOT DETERMINISTIC READS SQL DATA
BEGIN
  DECLARE v_count INT;

  SELECT COUNT(*) INTO v_count
    FROM auction_participations
   WHERE auction_id = p_auction_id;

  RETURN v_count;
END$$

DELIMITER ;
