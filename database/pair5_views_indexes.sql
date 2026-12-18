
USE vehicle_auction_dev;

-- ==========================================
-- PAIR 05: DATABASE VIEWS
-- ==========================================

-- 1. View notifications with user details

CREATE OR REPLACE VIEW vw_notifications_with_users AS
SELECT
    n.notification_id,
    n.user_id,
    u.full_name,
    u.email,
    n.title,
    n.message,
    n.is_read,
    n.created_at
FROM notifications n
INNER JOIN users u
    ON n.user_id = u.user_id;


-- 2. View unread notifications

CREATE OR REPLACE VIEW vw_unread_notifications AS
SELECT
    notification_id,
    user_id,
    title,
    message,
    created_at
FROM notifications
WHERE is_read = FALSE;


-- 3. View audit logs with user details

CREATE OR REPLACE VIEW vw_audit_logs_with_users AS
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
    ON a.actor_user_id = u.user_id;


-- ==========================================
-- PAIR 05: DATABASE INDEXES
-- ==========================================

-- 1. Index for notification date sorting

CREATE INDEX idx_notifications_created_at
ON notifications(created_at);


-- 2. Index for audit log date sorting

CREATE INDEX idx_audit_logs_created_at
ON audit_logs(created_at);
