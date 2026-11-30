USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_pair2_add_yard;
DROP PROCEDURE IF EXISTS sp_pair2_update_yard;
DROP PROCEDURE IF EXISTS sp_pair2_delete_yard;
DROP PROCEDURE IF EXISTS sp_pair2_get_yards;

DELIMITER $$

CREATE PROCEDURE sp_pair2_add_yard(
    IN p_location_name VARCHAR(100),
    IN p_address VARCHAR(255)
)
BEGIN
    INSERT INTO yard_locations (
        location_name,
        address
    )
    VALUES (
        p_location_name,
        p_address
    );

    SELECT LAST_INSERT_ID() AS yard_location_id;
END$$


CREATE PROCEDURE sp_pair2_update_yard(
    IN p_yard_location_id INT,
    IN p_location_name VARCHAR(100),
    IN p_address VARCHAR(255)
)
BEGIN
    UPDATE yard_locations
    SET
        location_name = p_location_name,
        address = p_address
    WHERE yard_location_id = p_yard_location_id;
END$$


CREATE PROCEDURE sp_pair2_delete_yard(
    IN p_yard_location_id INT
)
BEGIN
    IF EXISTS (
        SELECT 1 FROM vehicles
        WHERE yard_location_id = p_yard_location_id
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Yard contains registered vehicles';
    END IF;

    DELETE FROM yard_locations
    WHERE yard_location_id = p_yard_location_id;
END$$


CREATE PROCEDURE sp_pair2_get_yards()
BEGIN
    SELECT
        y.*,
        (
            SELECT COUNT(*)
            FROM vehicles v
            WHERE v.yard_location_id =
                y.yard_location_id
        ) AS total_vehicles
    FROM yard_locations y
    ORDER BY y.location_name;
END$$

DELIMITER ;