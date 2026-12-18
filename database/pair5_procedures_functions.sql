
```sql
USE vehicle_auction_dev;

-- ==========================================
-- PAIR 05: STORED PROCEDURES & FUNCTIONS
-- Developer: Kaveesha
-- Database: MySQL
-- ==========================================


-- ==========================================
-- PART 1: STORED PROCEDURES
-- ==========================================

-- Remove existing procedures before creating them

DROP PROCEDURE IF EXISTS sp_get_user_notification_report;
DROP PROCEDURE IF EXISTS sp_get_user_audit_report;

DELIMITER $$


-- 1. Get notification report for a user

CREATE PROCEDURE sp_get_user_notification_report(
    IN p_user_id INT
)
BEGIN
    SELECT
        u.user_id,
        u.full_name,
        COUNT(n.notification_id) AS total_notifications,
        SUM(CASE WHEN n.is_read = FALSE THEN 1 ELSE 0 END)
            AS unread_notifications,
        SUM(CASE WHEN n.is_read = TRUE THEN 1 ELSE 0 END)
            AS read_notifications
    FROM users u
    LEFT JOIN notifications n
        ON u.user_id = n.user_id
    WHERE u.user_id = p_user_id
    GROUP BY u.user_id, u.full_name;
END $$


-- 2. Get audit log report for a user

CREATE PROCEDURE sp_get_user_audit_report(
    IN p_user_id INT
)
BEGIN
    SELECT
        a.audit_log_id,
        a.actor_user_id,
        u.full_name,
        a.action,
        a.entity_type,
        a.entity_id,
        a.details,
        a.created_at
    FROM audit_logs a
    LEFT JOIN users u
        ON a.actor_user_id = u.user_id
    WHERE a.actor_user_id = p_user_id
    ORDER BY a.created_at DESC;
END $$

DELIMITER ;


-- ==========================================
-- PART 2: STORED FUNCTIONS
-- ==========================================

-- Remove existing function before creating it

DROP FUNCTION IF EXISTS fn_get_unread_notification_count;

DELIMITER $$


-- 1. Get unread notification count for a user

CREATE FUNCTION fn_get_unread_notification_count(
    p_user_id INT
)
RETURNS INT
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_unread_count INT;

    SELECT COUNT(*)
    INTO v_unread_count
    FROM notifications
    WHERE user_id = p_user_id
      AND is_read = FALSE;

    RETURN v_unread_count;
END $$

DELIMITER ;


-- ==========================================
-- END OF PAIR 05 PROCEDURES & FUNCTIONS
-- ==========================================
```