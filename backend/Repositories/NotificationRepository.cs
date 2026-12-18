
using MySqlConnector;
using VehicleAuction.Api.Models;

namespace VehicleAuction.Api.Repositories;

public class NotificationRepository
{
    private readonly string _connectionString;

    public NotificationRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "DefaultConnection is not configured.");
    }

    // Get notifications belonging to a specific user
    public async Task<List<Notification>> GetByUserIdAsync(
        int userId, bool unreadOnly = false)
    {
        var notifications = new List<Notification>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        var sql = @"
            SELECT notification_id, user_id, title, message,
                   is_read, created_at
            FROM notifications
            WHERE user_id = @userId
              AND (@unreadOnly = 0 OR is_read = 0)
            ORDER BY created_at DESC";

        await using var command = new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@userId", userId);
        command.Parameters.AddWithValue("@unreadOnly", unreadOnly);

        await using var reader = await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            notifications.Add(new Notification
            {
                NotificationId = reader.GetInt32("notification_id"),
                UserId = reader.GetInt32("user_id"),
                Title = reader.GetString("title"),
                Message = reader.GetString("message"),
                IsRead = reader.GetBoolean("is_read"),
                CreatedAt = reader.GetDateTime("created_at")
            });
        }

        return notifications;
    }

    // Get unread notification count
    public async Task<int> GetUnreadCountAsync(int userId)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        var sql = @"
            SELECT COUNT(*)
            FROM notifications
            WHERE user_id = @userId
              AND is_read = 0";

        await using var command = new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@userId", userId);

        var result = await command.ExecuteScalarAsync();

        return Convert.ToInt32(result);
    }

    // Mark a notification as read
    public async Task<bool> MarkAsReadAsync(
        int notificationId, int userId)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        var sql = @"
            UPDATE notifications
            SET is_read = 1
            WHERE notification_id = @notificationId
              AND user_id = @userId";

        await using var command = new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@notificationId", notificationId);

        command.Parameters.AddWithValue("@userId", userId);

        var affectedRows = await command.ExecuteNonQueryAsync();

        return affectedRows > 0;
    }
}
