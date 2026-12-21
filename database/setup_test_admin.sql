-- LOCAL DEVELOPMENT AND TESTING ONLY
-- Register testadmin@example.com before running.

USE vehicle_auction_dev;

START TRANSACTION;

UPDATE user_roles ur
JOIN users u ON ur.user_id = u.user_id
JOIN roles r ON ur.role_id = r.role_id
SET ur.role_id = (
    SELECT role_id
    FROM roles
    WHERE role_name = 'Admin'
)
WHERE u.email = 'testadmin@example.com'
AND u.account_status = 'Active'
AND r.role_name = 'Bidder';

COMMIT;

-- Verify Admin account

SELECT u.user_id,
       u.full_name,
       u.email,
       u.account_status,
       r.role_name
FROM users u
JOIN user_roles ur ON u.user_id = ur.user_id
JOIN roles r ON ur.role_id = r.role_id
WHERE u.email = 'testadmin@example.com';