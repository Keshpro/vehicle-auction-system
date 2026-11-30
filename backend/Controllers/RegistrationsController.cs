using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;
using VehicleAuction.Api.Services;

namespace VehicleAuction.Api.Controllers;

[ApiController]
[Route("api/auctions/{auctionId:int}")]
public class RegistrationsController : ControllerBase
{
    private readonly RegistrationService _service;

    public RegistrationsController(RegistrationService service)
    {
        _service = service;
    }

    private bool TryGetCurrentUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

    [HttpPost("register")]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> Register(int auctionId)
    {
        if (!TryGetCurrentUserId(out var userId))
            return Unauthorized(new { message = "Unable to identify the logged-in user." });

        try
        {
            await _service.RegisterAsync(auctionId, userId);
            return Ok(new { message = "Registered." });
        }
        catch (MySqlException ex) when (ex.SqlState == "45000")
        {
            var message = ex.Message;
            if (message == "Auction not found")
                return NotFound(new { message });
            if (message.Contains("already registered"))
                return Conflict(new { message });
            return BadRequest(new { message });
        }
    }

    [HttpGet("registration")]
    [Authorize]
    public async Task<IActionResult> GetRegistration(int auctionId)
    {
        if (!TryGetCurrentUserId(out var userId))
            return Unauthorized(new { message = "Unable to identify the logged-in user." });

        var registered = await _service.IsRegisteredAsync(auctionId, userId);
        return Ok(new { registered });
    }

    [HttpGet("participants")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetParticipants(int auctionId)
    {
        var participants = await _service.GetParticipantsAsync(auctionId);
        if (participants == null)
            return NotFound(new { message = $"Auction {auctionId} not found." });
        return Ok(participants);
    }
}
