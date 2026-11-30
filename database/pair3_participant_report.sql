USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_auction_participant_report;

DELIMITER $$

-- Cursor-based report: lists the bidders registered for one auction (in
-- registration order) with a running number, then a one-row summary.
-- auction_participations.bidder_id = bidder_profiles.user_id = users.user_id,
-- so users is joined directly on bidder_id for the name and email.
CREATE PROCEDURE sp_auction_participant_report(IN p_auction_id INT)
BEGIN
    DECLARE v_done             INT DEFAULT 0;
    DECLARE v_exists           INT DEFAULT 0;
    DECLARE v_participation_id INT;
    DECLARE v_name             VARCHAR(100);
    DECLARE v_email            VARCHAR(255);
    DECLARE v_status           VARCHAR(20);
    DECLARE v_registered_at    DATETIME;
    DECLARE v_total            INT DEFAULT 0;
    DECLARE v_registered       INT DEFAULT 0;

    -- Cursor step 1 - DECLARE: the query the cursor will walk through, row by row.
    DECLARE cur CURSOR FOR
        SELECT ap.participation_id, u.full_name, u.email, ap.status, ap.registered_at
          FROM auction_participations ap
          JOIN users u ON u.user_id = ap.bidder_id
         WHERE ap.auction_id = p_auction_id
         ORDER BY ap.registered_at, ap.participation_id;

    -- Cursor step 2 - NOT FOUND handler: when FETCH runs past the last row,
    -- set the flag instead of raising an error, so the loop can stop.
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    -- On any SQL error, clean up the temporary table and pass the error on.
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        DROP TEMPORARY TABLE IF EXISTS tmp_participant_report;
        RESIGNAL;
    END;

    SELECT COUNT(*) INTO v_exists
      FROM auctions WHERE auction_id = p_auction_id;

    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Auction not found';
    END IF;

    -- Start clean in case an earlier call in this session left the table behind.
    DROP TEMPORARY TABLE IF EXISTS tmp_participant_report;
    CREATE TEMPORARY TABLE tmp_participant_report (
        running_number   INT PRIMARY KEY,
        participation_id INT NOT NULL,
        bidder_name      VARCHAR(100) NOT NULL,
        bidder_email     VARCHAR(255) NOT NULL,
        status           VARCHAR(20) NOT NULL,
        registered_at    DATETIME NOT NULL
    );

    -- Cursor step 3 - OPEN: run the cursor's query so rows can be fetched.
    OPEN cur;

    read_loop: LOOP
        -- Cursor step 4 - FETCH: copy the next row into the variables.
        -- After the last row the NOT FOUND handler sets v_done = 1.
        FETCH cur INTO v_participation_id, v_name, v_email, v_status, v_registered_at;
        IF v_done = 1 THEN LEAVE read_loop; END IF;

        SET v_total = v_total + 1;
        IF v_status = 'Registered' THEN
            SET v_registered = v_registered + 1;
        END IF;

        INSERT INTO tmp_participant_report
            (running_number, participation_id, bidder_name, bidder_email, status, registered_at)
        VALUES
            (v_total, v_participation_id, v_name, v_email, v_status, v_registered_at);
    END LOOP;

    -- Cursor step 5 - CLOSE: release the cursor once all rows are read.
    CLOSE cur;

    -- Result set 1: one line per participant.
    SELECT * FROM tmp_participant_report ORDER BY running_number;

    -- Result set 2: one-row summary.
    SELECT p_auction_id AS auction_id,
           v_total      AS total_participants,
           v_registered AS registered_count;

    DROP TEMPORARY TABLE IF EXISTS tmp_participant_report;
END$$

DELIMITER ;
