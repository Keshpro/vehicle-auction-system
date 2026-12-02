
using VehicleAuction.Api.Models;
using VehicleAuction.Api.Repositories;

namespace VehicleAuction.Api.Services;

public class NotificationService
{
    private readonly NotificationRepository _repository;

    public NotificationService(NotificationRepository repository)
    {
        _repository = repository;
    }

    public Task<List<Notification>> GetNotificationsAsync(
        int userId, bool unreadOnly = false)
    {
        return _repository.GetByUserIdAsync(userId, unreadOnly);
    }

    public Task<int> GetUnreadCountAsync(int userId)
    {
        return _repository.GetUnreadCountAsync(userId);
    }

    public Task<bool> MarkAsReadAsync(
        int notificationId, int userId)
    {
        return _repository.MarkAsReadAsync(notificationId, userId);
    }
}
