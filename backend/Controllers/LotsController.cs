using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;
using VehicleAuction.Api.DTOs;
using VehicleAuction.Api.Services;

namespace VehicleAuction.Api.Controllers;

[ApiController]
[Route("api/auctions/{auctionId:int}/lots")]
public class LotsController : ControllerBase
{
    private readonly LotService _service;

    public LotsController(LotService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int auctionId)
    {
        var lots = await _service.GetLotsAsync(auctionId);
        if (lots == null)
            return NotFound(new { message = $"Auction {auctionId} not found." });
        return Ok(lots);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(int auctionId, [FromBody] CreateLotRequest request)
    {
        try
        {
            var lot = await _service.CreateLotAsync(auctionId, request);
            return Created($"/api/auctions/{auctionId}/lots/{lot.LotId}", lot);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (MySqlException ex)
        {
            // trg_lot_before_insert, CHECK constraints and unique keys.
            return BadRequest(new { message = ex.Message });
        }
    }
}
