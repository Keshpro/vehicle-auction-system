USE vehicle_auction_dev;

DROP TRIGGER IF EXISTS trg_pair2_vehicle_before_insert;
DROP TRIGGER IF EXISTS trg_pair2_vehicle_before_update;
DROP TRIGGER IF EXISTS trg_pair2_vehicle_after_insert;
DROP TRIGGER IF EXISTS trg_pair2_vehicle_after_update;
DROP TRIGGER IF EXISTS trg_pair2_vehicle_after_delete;

DELIMITER $$

CREATE TRIGGER trg_pair2_vehicle_before_insert
BEFORE INSERT ON vehicles
FOR EACH ROW
BEGIN
    IF NEW.manufacture_year < 1886
       OR NEW.manufacture_year >
          YEAR(CURDATE()) + 1 THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid manufacture year';
    END IF;

    IF NEW.mileage_km < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid mileage';
    END IF;

    IF TRIM(NEW.make) = ''
       OR TRIM(NEW.model) = ''
       OR TRIM(NEW.chassis_number) = '' THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Required vehicle details are missing';
    END IF;

    SET NEW.chassis_number =
        UPPER(TRIM(NEW.chassis_number));

    SET NEW.registration_number =
        NULLIF(
            UPPER(TRIM(NEW.registration_number)),
            ''
        );
END$$


CREATE TRIGGER trg_pair2_vehicle_before_update
BEFORE UPDATE ON vehicles
FOR EACH ROW
BEGIN
    IF NEW.manufacture_year < 1886
       OR NEW.manufacture_year >
          YEAR(CURDATE()) + 1 THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid manufacture year';
    END IF;

    IF NEW.mileage_km < 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid mileage';
    END IF;

    IF TRIM(NEW.make) = ''
       OR TRIM(NEW.model) = ''
       OR TRIM(NEW.chassis_number) = '' THEN

        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Required vehicle details are missing';
    END IF;

    SET NEW.chassis_number =
        UPPER(TRIM(NEW.chassis_number));

    SET NEW.registration_number =
        NULLIF(
            UPPER(TRIM(NEW.registration_number)),
            ''
        );
END$$


CREATE TRIGGER trg_pair2_vehicle_after_insert
AFTER INSERT ON vehicles
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (
        actor_user_id,
        action,
        entity_type,
        entity_id,
        details
    )
    VALUES (
        NULL,
        'CREATE',
        'Vehicle',
        NEW.vehicle_id,
        CONCAT(
            'Vehicle added: ',
            NEW.make, ' ', NEW.model
        )
    );
END$$


CREATE TRIGGER trg_pair2_vehicle_after_update
AFTER UPDATE ON vehicles
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (
        actor_user_id,
        action,
        entity_type,
        entity_id,
        details
    )
    VALUES (
        NULL,
        'UPDATE',
        'Vehicle',
        NEW.vehicle_id,
        JSON_OBJECT(
            'old_make', OLD.make,
            'new_make', NEW.make,
            'old_model', OLD.model,
            'new_model', NEW.model,
            'old_yard', OLD.yard_location_id,
            'new_yard', NEW.yard_location_id,
            'old_mileage', OLD.mileage_km,
            'new_mileage', NEW.mileage_km
        )
    );
END$$


CREATE TRIGGER trg_pair2_vehicle_after_delete
AFTER DELETE ON vehicles
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (
        actor_user_id,
        action,
        entity_type,
        entity_id,
        details
    )
    VALUES (
        NULL,
        'DELETE',
        'Vehicle',
        OLD.vehicle_id,
        CONCAT(
            'Vehicle deleted: ',
            OLD.make, ' ', OLD.model
        )
    );
END$$

DELIMITER ;