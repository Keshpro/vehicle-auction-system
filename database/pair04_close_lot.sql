 
USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_close_lot;

DELIMITER $$

CREATE PROCEDURE sp_close_lot(
    IN p_lot_id INT,
    IN p_actor_user_id INT,
    IN p_force_close BOOLEAN
)
main: BEGIN

    DECLARE v_lot_count INT DEFAULT 0;
    DECLARE v_result_count INT DEFAULT 0;

    DECLARE v_lot_status VARCHAR(20);
    DECLARE v_reserve_price DECIMAL(12,2);
    DECLARE v_bidding_ends_at DATETIME;

    DECLARE v_winning_bid_id INT DEFAULT NULL;
    DECLARE v_highest_bid DECIMAL(12,2) DEFAULT NULL;
    DECLARE v_result_status VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    -- 1. Check whether the lot exists
    SELECT COUNT(*)
    INTO v_lot_count
    FROM vehicle_lots
    WHERE lot_id = p_lot_id;

    IF v_lot_count = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lot not found';
    END IF;

    -- 2. Lock the lot row
    SELECT status, reserve_price, bidding_ends_at
    INTO v_lot_status, v_reserve_price, v_bidding_ends_at
    FROM vehicle_lots
    WHERE lot_id = p_lot_id
    FOR UPDATE;

    -- 3. Check whether the lot is already closed
    SELECT COUNT(*)
    INTO v_result_count
    FROM lot_results
    WHERE lot_id = p_lot_id;

    IF v_result_count > 0 THEN

        COMMIT;

        SELECT lot_id, winning_bid_id, result_status, closed_at
        FROM lot_results
        WHERE lot_id = p_lot_id;

        LEAVE main;

    END IF;

    -- 4. Automatic closure must wait until the deadline
    IF p_force_close = FALSE
       AND NOW() < v_bidding_ends_at THEN

        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Auction deadline has not been reached';

    END IF;

    -- 5. Determine the auction result
    IF v_lot_status = 'Withdrawn' THEN

        SET v_result_status = 'Withdrawn';
        SET v_winning_bid_id = NULL;

    ELSE

        -- Find the highest bid
        -- Scalar subqueries return NULL when no bids exist
        SELECT
            (
                SELECT bid_id
                FROM bids
                WHERE lot_id = p_lot_id
                ORDER BY amount DESC, placed_at ASC, bid_id ASC
                LIMIT 1
            ),
            (
                SELECT amount
                FROM bids
                WHERE lot_id = p_lot_id
                ORDER BY amount DESC, placed_at ASC, bid_id ASC
                LIMIT 1
            )
        INTO v_winning_bid_id, v_highest_bid;

        -- No bids = Unsold
        IF v_winning_bid_id IS NULL THEN

            SET v_result_status = 'Unsold';

        -- Reserve price not reached = Unsold
        ELSEIF v_reserve_price IS NOT NULL
               AND v_highest_bid < v_reserve_price THEN

            SET v_result_status = 'Unsold';
            SET v_winning_bid_id = NULL;

        -- Reserve price reached = Sold
        ELSE

            SET v_result_status = 'Sold';

        END IF;

        -- Update lot status
        UPDATE vehicle_lots
        SET status = 'Closed'
        WHERE lot_id = p_lot_id;

    END IF;

    -- 6. Save final auction result
    INSERT INTO lot_results (
        lot_id,
        winning_bid_id,
        result_status,
        closed_at
    )
    VALUES (
        p_lot_id,
        v_winning_bid_id,
        v_result_status,
        NOW()
    );

    -- 7. Save audit log
    INSERT INTO audit_logs (
        actor_user_id,
        action,
        entity_type,
        entity_id,
        details
    )
    VALUES (
        p_actor_user_id,
        'CLOSE_LOT',
        'lot',
        p_lot_id,
        CONCAT('Lot closed with result: ', v_result_status)
    );

    -- 8. Save event in outbox
    INSERT INTO outbox_events (
        event_type,
        payload
    )
    VALUES (
        'LotClosed',
        JSON_OBJECT(
            'lotId', p_lot_id,
            'resultStatus', v_result_status,
            'winningBidId', v_winning_bid_id
        )
    );

    -- 9. Commit transaction
    COMMIT;

    -- 10. Return final result
    SELECT lot_id, winning_bid_id, result_status, closed_at
    FROM lot_results
    WHERE lot_id = p_lot_id;

END$$

DELIMITER ;
