USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_pair2_add_vehicle;
DROP PROCEDURE IF EXISTS sp_pair2_update_vehicle;
DROP PROCEDURE IF EXISTS sp_pair2_delete_vehicle;
DROP PROCEDURE IF EXISTS sp_pair2_get_vehicle;

DELIMITER $$

CREATE PROCEDURE sp_pair2_add_vehicle(
    IN p_consignor_id INT,
    IN p_yard_location_id INT,
    IN p_registration_number VARCHAR(30),
    IN p_chassis_number VARCHAR(50),
    IN p_make VARCHAR(50),
    IN p_model VARCHAR(50),
    IN p_manufacture_year INT,
    IN p_colour VARCHAR(30),
    IN p_mileage_km INT,
    IN p_fuel_type VARCHAR(30),
    IN p_transmission VARCHAR(30),
    IN p_description TEXT
)
BEGIN
    INSERT INTO vehicles (
        consignor_id,
        yard_location_id,
        registration_number,
        chassis_number,
        make,
        model,
        manufacture_year,
        colour,
        mileage_km,
        fuel_type,
        transmission,
        description
    )
    VALUES (
        p_consignor_id,
        p_yard_location_id,
        NULLIF(TRIM(p_registration_number), ''),
        p_chassis_number,
        p_make,
        p_model,
        p_manufacture_year,
        p_colour,
        p_mileage_km,
        p_fuel_type,
        p_transmission,
        p_description
    );

    SELECT LAST_INSERT_ID() AS vehicle_id;
END$$


CREATE PROCEDURE sp_pair2_update_vehicle(
    IN p_vehicle_id INT,
    IN p_consignor_id INT,
    IN p_yard_location_id INT,
    IN p_registration_number VARCHAR(30),
    IN p_chassis_number VARCHAR(50),
    IN p_make VARCHAR(50),
    IN p_model VARCHAR(50),
    IN p_manufacture_year INT,
    IN p_colour VARCHAR(30),
    IN p_mileage_km INT,
    IN p_fuel_type VARCHAR(30),
    IN p_transmission VARCHAR(30),
    IN p_description TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM vehicles
        WHERE vehicle_id = p_vehicle_id
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Vehicle not found';
    END IF;

    UPDATE vehicles
    SET
        consignor_id = p_consignor_id,
        yard_location_id = p_yard_location_id,
        registration_number =
            NULLIF(TRIM(p_registration_number), ''),
        chassis_number = p_chassis_number,
        make = p_make,
        model = p_model,
        manufacture_year = p_manufacture_year,
        colour = p_colour,
        mileage_km = p_mileage_km,
        fuel_type = p_fuel_type,
        transmission = p_transmission,
        description = p_description
    WHERE vehicle_id = p_vehicle_id;
END$$


CREATE PROCEDURE sp_pair2_delete_vehicle(
    IN p_vehicle_id INT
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

    IF EXISTS (
        SELECT 1 FROM vehicle_lots
        WHERE vehicle_id = p_vehicle_id
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Vehicle is linked to an auction';
    END IF;

    DELETE FROM vehicle_photos
    WHERE vehicle_id = p_vehicle_id;

    DELETE FROM vehicles
    WHERE vehicle_id = p_vehicle_id;

    COMMIT;
END$$


CREATE PROCEDURE sp_pair2_get_vehicle(
    IN p_vehicle_id INT
)
BEGIN
    SELECT
        v.*,
        c.name AS consignor_name,
        y.location_name AS yard_name
    FROM vehicles v
    JOIN consignors c
        ON v.consignor_id = c.consignor_id
    JOIN yard_locations y
        ON v.yard_location_id = y.yard_location_id
    WHERE v.vehicle_id = p_vehicle_id;

    SELECT *
    FROM vehicle_photos
    WHERE vehicle_id = p_vehicle_id
    ORDER BY is_cover DESC, display_order, photo_id;
END$$

DELIMITER ;