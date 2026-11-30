using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MySqlConnector;
using VehicleAuction.Api.Repositories;

namespace VehicleAuction.Api.Controllers;

[ApiController]
[Route("api/vehicles/{vehicleId:int}/photos")]
public class VehiclePhotosController : ControllerBase
{
    private readonly VehiclePhotoRepository _repository;

    public VehiclePhotosController(
        VehiclePhotoRepository repository)
    {
        _repository = repository;
    }

    // GET VEHICLE PHOTOS

    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetPhotos(int vehicleId)
    {
        if (vehicleId <= 0)
            return BadRequest(new
            {
                message = "Invalid vehicle ID."
            });

        return Ok(
            await _repository.GetByVehicleIdAsync(vehicleId));
    }

    // ADD VEHICLE PHOTO

    [Authorize(Policy = "VehicleManagement")]
    [HttpPost]
    public async Task<IActionResult> AddPhoto(
        int vehicleId,
        [FromBody] AddVehiclePhotoRequest request)
    {
        if (vehicleId <= 0)
            return BadRequest(new
            {
                message = "Invalid vehicle ID."
            });

        if (string.IsNullOrWhiteSpace(request.PhotoUrl) ||
            request.PhotoUrl.Trim().Length > 500 ||
            !Uri.TryCreate(
                request.PhotoUrl.Trim(),
                UriKind.Absolute,
                out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttps &&
             uri.Scheme != Uri.UriSchemeHttp))
        {
            return BadRequest(new
            {
                message = "A valid HTTP or HTTPS photo URL is required."
            });
        }

        if (request.DisplayOrder < 0)
            return BadRequest(new
            {
                message = "Display order cannot be negative."
            });

        try
        {
            var photoId = await _repository.AddAsync(
                vehicleId,
                request.PhotoUrl.Trim(),
                request.IsCover,
                request.DisplayOrder);

            return CreatedAtAction(
                nameof(GetPhotos),
                new { vehicleId },
                new
                {
                    photoId,
                    vehicleId,
                    message = "Vehicle photo added successfully."
                });
        }
        catch (MySqlException ex)
            when (ex.Number == 1452 ||
                  (ex.Number == 1644 &&
                   ex.Message == "Vehicle not found"))
        {
            return NotFound(new
            {
                message = "Vehicle does not exist."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1644)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }

    // SET COVER PHOTO

    [Authorize(Policy = "VehicleManagement")]
    [HttpPut("{photoId:int}/cover")]
    public async Task<IActionResult> SetCover(
        int vehicleId,
        int photoId)
    {
        if (vehicleId <= 0 || photoId <= 0)
            return BadRequest(new
            {
                message = "Invalid vehicle or photo ID."
            });

        var updated = await _repository.SetCoverAsync(
            vehicleId, photoId);

        if (!updated)
            return NotFound(new
            {
                message = "Vehicle photo not found."
            });

        return Ok(new
        {
            message = "Cover photo updated successfully."
        });
    }

    // DELETE VEHICLE PHOTO

    [Authorize(Policy = "VehicleManagement")]
    [HttpDelete("{photoId:int}")]
    public async Task<IActionResult> DeletePhoto(
        int vehicleId,
        int photoId)
    {
        if (vehicleId <= 0 || photoId <= 0)
            return BadRequest(new
            {
                message = "Invalid vehicle or photo ID."
            });

        var deleted = await _repository.DeleteAsync(
            vehicleId, photoId);

        if (!deleted)
            return NotFound(new
            {
                message = "Vehicle photo not found."
            });

        return Ok(new
        {
            message = "Vehicle photo deleted successfully."
        });
    }
}

public sealed class AddVehiclePhotoRequest
{
    public string PhotoUrl { get; set; } = string.Empty;

    public bool IsCover { get; set; }

    public int DisplayOrder { get; set; }
}