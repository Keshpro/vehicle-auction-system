using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;
using VehicleAuction.Api.Services;

namespace VehicleAuction.Api.Controllers;

[ApiController]
[Route("api/lots")]
public class LotActionsController : ControllerBase
{
    private readonly LotService _service;

    public LotActionsController(LotService service) => _service = service;

    private bool TryGetCurrentUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

    [HttpPost("{lotId:int}/withdraw")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Withdraw(int lotId)
    {
        if (!TryGetCurrentUserId(out var adminId))
            return Unauthorized(new { message = "Unable to identify the logged-in admin." });

        try
        {
            await _service.WithdrawLotAsync(lotId, adminId);
            return Ok(new { message = "Lot withdrawn." });
        }
        catch (MySqlException ex) when (ex.SqlState == "45000")
        {
            if (ex.Message == "Lot not found") return NotFound(new { message = ex.Message });
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{lotId:int}/close")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Close(int lotId)
    {
        if (!TryGetCurrentUserId(out var adminId))
            return Unauthorized(new { message = "Unable to identify the logged-in admin." });

        try
        {
            var result = await _service.CloseLotAsync(lotId, adminId, forceClose: true);
            return Ok(result);
        }
        catch (MySqlException ex) when (ex.SqlState == "45000")
        {
            if (ex.Message == "Lot not found") return NotFound(new { message = ex.Message });
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("{lotId:int}/result")]
    [Authorize]
    public async Task<IActionResult> GetResult(int lotId)
    {
        var result = await _service.GetLotResultAsync(lotId);
        return result is null ? NotFound(new { message = "Lot result not found." }) : Ok(result);
    }
}
