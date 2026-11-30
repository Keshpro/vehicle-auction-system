USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_pair2_add_consignor;
DROP PROCEDURE IF EXISTS sp_pair2_update_consignor;
DROP PROCEDURE IF EXISTS sp_pair2_delete_consignor;
DROP PROCEDURE IF EXISTS sp_pair2_get_consignors;

DELIMITER $$

CREATE PROCEDURE sp_pair2_add_consignor(
    IN p_name VARCHAR(100),
    IN p_phone VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_address VARCHAR(255)
)
BEGIN
    INSERT INTO consignors (
        name, phone, email, address
    )
    VALUES (
        p_name, p_phone, p_email, p_address
    );

    SELECT LAST_INSERT_ID() AS consignor_id;
END$$


CREATE PROCEDURE sp_pair2_update_consignor(
    IN p_consignor_id INT,
    IN p_name VARCHAR(100),
    IN p_phone VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_address VARCHAR(255)
)
BEGIN
    UPDATE consignors
    SET
        name = p_name,
        phone = p_phone,
        email = p_email,
        address = p_address
    WHERE consignor_id = p_consignor_id;
END$$


CREATE PROCEDURE sp_pair2_delete_consignor(
    IN p_consignor_id INT
)
BEGIN
    IF EXISTS (
        SELECT 1 FROM vehicles
        WHERE consignor_id = p_consignor_id
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Consignor has registered vehicles';
    END IF;

    DELETE FROM consignors
    WHERE consignor_id = p_consignor_id;
END$$


CREATE PROCEDURE sp_pair2_get_consignors()
BEGIN
    SELECT
        c.*,
        (
            SELECT COUNT(*)
            FROM vehicles v
            WHERE v.consignor_id = c.consignor_id
        ) AS total_vehicles
    FROM consignors c
    ORDER BY c.name;
END$$

DELIMITER ;