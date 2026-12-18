
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VehicleAuction.Api.Services;

namespace VehicleAuction.Api.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly NotificationService _notificationService;

    public NotificationsController(
        NotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    private int GetCurrentUserId()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(userId, out var id))
        {
            throw new UnauthorizedAccessException(
                "Invalid user session.");
        }

        return id;
    }

    // GET: api/notifications
    [HttpGet]
    public async Task<IActionResult> GetNotifications(
        [FromQuery] bool unreadOnly = false)
    {
        var userId = GetCurrentUserId();

        var notifications =
            await _notificationService.GetNotificationsAsync(
                userId, unreadOnly);

        return Ok(notifications);
    }

    // GET: api/notifications/unread-count
    [HttpGet("unread-count")]
    public async Task<IActionResult> GetUnreadCount()
    {
        var userId = GetCurrentUserId();

        var count =
            await _notificationService.GetUnreadCountAsync(userId);

        return Ok(new { unreadCount = count });
    }

    // PUT: api/notifications/{id}/read
    [HttpPut("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        if (id <= 0)
            return BadRequest(new { message = "Invalid notification ID." });

        var userId = GetCurrentUserId();

        var success =
            await _notificationService.MarkAsReadAsync(id, userId);

        if (!success)
        {
            return NotFound(new
            {
                message = "Notification not found."
            });
        }

        return Ok(new { message = "Notification marked as read." });
    }
}
