USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_pair2_create_indexes;

DELIMITER $$

CREATE PROCEDURE sp_pair2_create_indexes()
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
        AND table_name = 'vehicles'
        AND index_name = 'idx_pair2_vehicle_make_model'
    ) THEN

        CREATE INDEX idx_pair2_vehicle_make_model
        ON vehicles(make, model);

    END IF;


    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
        AND table_name = 'vehicles'
        AND index_name = 'idx_pair2_vehicle_year'
    ) THEN

        CREATE INDEX idx_pair2_vehicle_year
        ON vehicles(manufacture_year);

    END IF;


    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
        AND table_name = 'vehicles'
        AND index_name = 'idx_pair2_vehicle_fuel_transmission'
    ) THEN

        CREATE INDEX idx_pair2_vehicle_fuel_transmission
        ON vehicles(fuel_type, transmission);

    END IF;


    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
        AND table_name = 'vehicle_photos'
        AND index_name = 'idx_pair2_photo_order'
    ) THEN

        CREATE INDEX idx_pair2_photo_order
        ON vehicle_photos(
            vehicle_id,
            is_cover,
            display_order
        );

    END IF;


    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
        AND table_name = 'vehicles'
        AND index_name = 'idx_pair2_vehicle_created'
    ) THEN

        CREATE INDEX idx_pair2_vehicle_created
        ON vehicles(created_at);

    END IF;

END$$

DELIMITER ;

CALL sp_pair2_create_indexes();

DROP PROCEDURE sp_pair2_create_indexes;


SHOW INDEX FROM vehicles;

SHOW INDEX FROM vehicle_photos;