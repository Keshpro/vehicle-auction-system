USE vehicle_auction_dev;

-- =====================================
-- PAIR 05: NOTIFICATIONS & REPORTS
-- Developer: Kaveesha
-- Database: MySQL
-- =====================================


-- 1. Display all notifications

SELECT
    notification_id,
    user_id,
    title,
    message,
    is_read,
    created_at
FROM notifications
ORDER BY created_at DESC;


-- 2. Display notifications with user details

SELECT
    n.notification_id,
    u.full_name,
    u.email,
    n.title,
    n.message,
    n.is_read,
    n.created_at
FROM notifications n
INNER JOIN users u
    ON n.user_id = u.user_id;


-- 3. Display unread notifications

SELECT *
FROM notifications
WHERE is_read = FALSE
ORDER BY created_at DESC;


-- 4. Count notifications for each user

SELECT
    u.user_id,
    u.full_name,
    COUNT(n.notification_id) AS total_notifications
FROM users u
LEFT JOIN notifications n
    ON u.user_id = n.user_id
GROUP BY u.user_id, u.full_name;


-- 5. Display users with more than 5 notifications

SELECT
    u.user_id,
    u.full_name,
    COUNT(n.notification_id) AS total_notifications
FROM users u
INNER JOIN notifications n
    ON u.user_id = n.user_id
GROUP BY u.user_id, u.full_name
HAVING COUNT(n.notification_id) > 5;

-- 6. Display notifications for a specific user

SELECT *
FROM notifications
WHERE user_id = 1
ORDER BY created_at DESC;


-- 7. Display read notifications

SELECT *
FROM notifications
WHERE is_read = TRUE;


-- 8. Count unread notifications per user

SELECT
    user_id,
    COUNT(*) AS unread_count
FROM notifications
WHERE is_read = FALSE
GROUP BY user_id;


-- ==========================================
-- AUDIT LOG QUERIES
-- ==========================================

-- 9. Display all audit logs

SELECT *
FROM audit_logs
ORDER BY created_at DESC;


-- 10. Display audit logs with user details

SELECT
    a.audit_log_id,
    u.full_name,
    a.action,
    a.entity_type,
    a.entity_id,
    a.details,
    a.created_at
FROM audit_logs a
LEFT JOIN users u
    ON a.actor_user_id = u.user_id;


-- 11. Count activities performed by each user

SELECT
    actor_user_id,
    COUNT(*) AS total_activities
FROM audit_logs
GROUP BY actor_user_id;


-- 12. Count activities by action type

SELECT
    action,
    COUNT(*) AS action_count
FROM audit_logs
GROUP BY action
ORDER BY action_count DESC;


-- 13. Display action types performed more than 5 times

SELECT
    action,
    COUNT(*) AS action_count
FROM audit_logs
GROUP BY action
HAVING COUNT(*) > 5;


-- ==========================================
-- OUTBOX EVENT QUERIES
-- ==========================================

-- 14. Display all outbox events

SELECT
    event_id,
    event_type,
    payload,
    created_at,
    processed_at,
    attempt_count
FROM outbox_events
ORDER BY created_at DESC;


-- 15. Display pending events

SELECT *
FROM outbox_events
WHERE processed_at IS NULL
ORDER BY created_at ASC;


-- 16. Display successfully processed events

SELECT *
FROM outbox_events
WHERE processed_at IS NOT NULL
ORDER BY processed_at DESC;


-- 17. Count events by event type

SELECT
    event_type,
    COUNT(*) AS total_events
FROM outbox_events
GROUP BY event_type
ORDER BY total_events DESC;


-- 18. Count pending events

SELECT
    COUNT(*) AS pending_events
FROM outbox_events
WHERE processed_at IS NULL;


-- 19. Display events with multiple processing attempts

SELECT
    event_id,
    event_type,
    attempt_count,
    created_at
FROM outbox_events
WHERE attempt_count > 1
ORDER BY attempt_count DESC;
