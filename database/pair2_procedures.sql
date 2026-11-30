USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_pair2_search_vehicles;
DROP PROCEDURE IF EXISTS sp_pair2_add_photo;
DROP PROCEDURE IF EXISTS sp_pair2_delete_photo;
DROP PROCEDURE IF EXISTS sp_pair2_set_cover_photo;
DROP PROCEDURE IF EXISTS sp_pair2_transfer_vehicle;

DELIMITER $$

CREATE PROCEDURE sp_pair2_search_vehicles(
    IN p_keyword VARCHAR(100),
    IN p_make VARCHAR(50),
    IN p_fuel_type VARCHAR(30),
    IN p_transmission VARCHAR(30),
    IN p_min_year INT,
    IN p_max_year INT,
    IN p_max_mileage INT
)
BEGIN
    SELECT
        v.*,
        c.name AS consignor_name,
        y.location_name AS yard_name,
        (
            SELECT vp.photo_url
            FROM vehicle_photos vp
            WHERE vp.vehicle_id = v.vehicle_id
            ORDER BY
                vp.is_cover DESC,
                vp.display_order,
                vp.photo_id
            LIMIT 1
        ) AS cover_photo
    FROM vehicles v
    JOIN consignors c
        ON v.consignor_id = c.consignor_id
    JOIN yard_locations y
        ON v.yard_location_id = y.yard_location_id
    WHERE
        (
            p_keyword IS NULL
            OR CONCAT_WS(
                ' ',
                v.make,
                v.model,
                v.registration_number,
                v.chassis_number
            ) LIKE CONCAT('%', p_keyword, '%')
        )
        AND (
            p_make IS NULL OR v.make = p_make
        )
        AND (
            p_fuel_type IS NULL
            OR v.fuel_type = p_fuel_type
        )
        AND (
            p_transmission IS NULL
            OR v.transmission = p_transmission
        )
        AND (
            p_min_year IS NULL
            OR v.manufacture_year >= p_min_year
        )
        AND (
            p_max_year IS NULL
            OR v.manufacture_year <= p_max_year
        )
        AND (
            p_max_mileage IS NULL
            OR v.mileage_km <= p_max_mileage
        )
    ORDER BY v.created_at DESC, v.vehicle_id DESC;
END$$


CREATE PROCEDURE sp_pair2_add_photo(
    IN p_vehicle_id INT,
    IN p_photo_url VARCHAR(500),
    IN p_is_cover BOOLEAN,
    IN p_display_order INT
)
BEGIN
    DECLARE v_id INT DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT vehicle_id INTO v_id
    FROM vehicles
    WHERE vehicle_id = p_vehicle_id
    FOR UPDATE;

    IF v_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Vehicle not found';
    END IF;

    IF p_is_cover = TRUE THEN
        UPDATE vehicle_photos
        SET is_cover = FALSE
        WHERE vehicle_id = p_vehicle_id;
    END IF;

    INSERT INTO vehicle_photos (
        vehicle_id,
        photo_url,
        is_cover,
        display_order
    )
    VALUES (
        p_vehicle_id,
        p_photo_url,
        COALESCE(p_is_cover, FALSE),
        COALESCE(p_display_order, 0)
    );

    SELECT LAST_INSERT_ID() AS photo_id;

    COMMIT;
END$$


CREATE PROCEDURE sp_pair2_delete_photo(
    IN p_photo_id INT
)
BEGIN
    DELETE FROM vehicle_photos
    WHERE photo_id = p_photo_id;
END$$


CREATE PROCEDURE sp_pair2_set_cover_photo(
    IN p_vehicle_id INT,
    IN p_photo_id INT
)
BEGIN
    DECLARE v_id INT DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT vehicle_id INTO v_id
    FROM vehicles
    WHERE vehicle_id = p_vehicle_id
    FOR UPDATE;

    IF NOT EXISTS (
        SELECT 1 FROM vehicle_photos
        WHERE photo_id = p_photo_id
        AND vehicle_id = p_vehicle_id
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid vehicle photo';
    END IF;

    UPDATE vehicle_photos
    SET is_cover = (photo_id = p_photo_id)
    WHERE vehicle_id = p_vehicle_id;

    COMMIT;
END$$


CREATE PROCEDURE sp_pair2_transfer_vehicle(
    IN p_vehicle_id INT,
    IN p_new_yard_id INT
)
BEGIN
    UPDATE vehicles
    SET yard_location_id = p_new_yard_id
    WHERE vehicle_id = p_vehicle_id;
END$$

DELIMITER ;