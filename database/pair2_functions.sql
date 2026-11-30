USE vehicle_auction_dev;

DROP FUNCTION IF EXISTS fn_pair2_vehicle_age;
DROP FUNCTION IF EXISTS fn_pair2_photo_count;
DROP FUNCTION IF EXISTS fn_pair2_consignor_vehicle_count;
DROP FUNCTION IF EXISTS fn_pair2_yard_vehicle_count;

DELIMITER $$

CREATE FUNCTION fn_pair2_vehicle_age(
    p_year INT
)
RETURNS INT
NOT DETERMINISTIC
NO SQL
BEGIN
    RETURN GREATEST(
        0,
        YEAR(CURDATE()) - p_year
    );
END$$


CREATE FUNCTION fn_pair2_photo_count(
    p_vehicle_id INT
)
RETURNS INT
NOT DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_count INT;

    SELECT COUNT(*) INTO v_count
    FROM vehicle_photos
    WHERE vehicle_id = p_vehicle_id;

    RETURN v_count;
END$$


CREATE FUNCTION fn_pair2_consignor_vehicle_count(
    p_consignor_id INT
)
RETURNS INT
NOT DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_count INT;

    SELECT COUNT(*) INTO v_count
    FROM vehicles
    WHERE consignor_id = p_consignor_id;

    RETURN v_count;
END$$


CREATE FUNCTION fn_pair2_yard_vehicle_count(
    p_yard_id INT
)
RETURNS INT
NOT DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_count INT;

    SELECT COUNT(*) INTO v_count
    FROM vehicles
    WHERE yard_location_id = p_yard_id;

    RETURN v_count;
END$$

DELIMITER ;