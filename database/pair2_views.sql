USE vehicle_auction_dev;
GO

CREATE OR ALTER VIEW vw_pair2_vehicle_details AS
SELECT
    v.*,
    c.name AS consignor_name,
    c.phone AS consignor_phone,
    c.email AS consignor_email,
    y.location_name AS yard_name,
    y.address AS yard_address,
    fn_pair2_vehicle_age(
        v.manufacture_year
    ) AS vehicle_age,
    (
        SELECT COUNT(*)
        FROM vehicle_photos vp
        WHERE vp.vehicle_id = v.vehicle_id
    ) AS photo_count,
    (
        SELECT TOP (1) vp.photo_url
        FROM vehicle_photos vp
        WHERE vp.vehicle_id = v.vehicle_id
        ORDER BY
            vp.is_cover DESC,
            vp.display_order,
            vp.photo_id
    ) AS cover_photo

FROM vehicles v

INNER JOIN consignors c
    ON v.consignor_id = c.consignor_id

INNER JOIN yard_locations y
    ON v.yard_location_id = y.yard_location_id;
GO


CREATE OR ALTER VIEW vw_pair2_vehicle_gallery AS
SELECT
    v.vehicle_id,
    v.make,
    v.model,
    vp.photo_id,
    vp.photo_url,
    vp.is_cover,
    vp.display_order
FROM vehicles v
LEFT JOIN vehicle_photos vp
    ON v.vehicle_id = vp.vehicle_id;
GO


CREATE OR ALTER VIEW vw_pair2_consignor_summary AS
SELECT
    c.consignor_id,
    c.name,
    c.email,
    c.phone,
    COUNT(v.vehicle_id) AS total_vehicles
FROM consignors c
LEFT JOIN vehicles v
    ON c.consignor_id = v.consignor_id
GROUP BY
    c.consignor_id,
    c.name,
    c.email,
    c.phone;
GO


CREATE OR ALTER VIEW vw_pair2_yard_summary AS
SELECT
    y.yard_location_id,
    y.location_name,
    y.address,
    COUNT(v.vehicle_id) AS total_vehicles
FROM yard_locations y
LEFT JOIN vehicles v
    ON y.yard_location_id = v.yard_location_id
GROUP BY
    y.yard_location_id,
    y.location_name,
    y.address;
GO


CREATE OR ALTER VIEW vw_pair2_vehicle_auctions AS
SELECT
    v.vehicle_id,
    v.make,
    v.model,
    a.auction_id,
    a.title AS auction_title,
    vl.lot_id,
    vl.lot_number,
    vl.starting_price,
    vl.status AS lot_status,
    a.starts_at,
    a.ends_at
FROM vehicles v
JOIN vehicle_lots vl
    ON v.vehicle_id = vl.vehicle_id
JOIN auctions a
    ON vl.auction_id = a.auction_id;
GO