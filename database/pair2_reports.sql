USE vehicle_auction_dev;

DROP PROCEDURE IF EXISTS sp_pair2_dashboard_summary;
DROP PROCEDURE IF EXISTS sp_pair2_brand_report;
DROP PROCEDURE IF EXISTS sp_pair2_fuel_report;
DROP PROCEDURE IF EXISTS sp_pair2_monthly_report;
DROP PROCEDURE IF EXISTS sp_pair2_yard_report;

DELIMITER $$

CREATE PROCEDURE sp_pair2_dashboard_summary()
BEGIN
    SELECT
        (
            SELECT COUNT(*) FROM vehicles
        ) AS total_vehicles,

        (
            SELECT COUNT(*) FROM consignors
        ) AS total_consignors,

        (
            SELECT COUNT(*) FROM yard_locations
        ) AS total_yards,

        (
            SELECT COUNT(*) FROM vehicle_photos
        ) AS total_photos,

        (
            SELECT COUNT(DISTINCT make)
            FROM vehicles
        ) AS total_brands,

        (
            SELECT COUNT(DISTINCT vehicle_id)
            FROM vehicle_lots
        ) AS vehicles_in_auctions,

        (
            SELECT COUNT(*)
            FROM vehicles v
            WHERE NOT EXISTS (
                SELECT 1 FROM vehicle_lots vl
                WHERE vl.vehicle_id = v.vehicle_id
            )
        ) AS unassigned_vehicles;
END$$


CREATE PROCEDURE sp_pair2_brand_report()
BEGIN
    SELECT
        make AS brand,
        COUNT(*) AS total_vehicles,
        AVG(manufacture_year) AS average_year,
        AVG(mileage_km) AS average_mileage
    FROM vehicles
    GROUP BY make
    ORDER BY total_vehicles DESC, brand;
END$$


CREATE PROCEDURE sp_pair2_fuel_report()
BEGIN
    SELECT
        COALESCE(
            fuel_type,
            'Not specified'
        ) AS fuel_type,
        COUNT(*) AS total_vehicles
    FROM vehicles
    GROUP BY fuel_type
    ORDER BY total_vehicles DESC;
END$$


CREATE PROCEDURE sp_pair2_monthly_report()
BEGIN
    SELECT
        YEAR(created_at) AS report_year,
        MONTH(created_at) AS report_month,
        COUNT(*) AS vehicles_added
    FROM vehicles
    GROUP BY
        YEAR(created_at),
        MONTH(created_at)
    ORDER BY
        report_year DESC,
        report_month DESC;
END$$


CREATE PROCEDURE sp_pair2_yard_report()
BEGIN
    SELECT
        y.yard_location_id,
        y.location_name,
        COUNT(v.vehicle_id) AS total_vehicles,
        AVG(v.mileage_km) AS average_mileage
    FROM yard_locations y
    LEFT JOIN vehicles v
        ON y.yard_location_id =
            v.yard_location_id
    GROUP BY
        y.yard_location_id,
        y.location_name
    ORDER BY total_vehicles DESC;
END$$

DELIMITER ;