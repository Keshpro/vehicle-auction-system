using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MySqlConnector;
using VehicleAuction.Api.DTOs;
using VehicleAuction.Api.Repositories;

[ApiController]
[Route("api/vehicles")]
public class VehiclesController : ControllerBase
{
    private readonly VehicleRepository _repository;

    public VehiclesController(VehicleRepository repository)
    {
        _repository = repository;
    }

    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _repository.GetAllAsync());
    }

    [AllowAnonymous]
    [HttpGet("search")]
    public async Task<IActionResult> Search(
        [FromQuery] string? make,
        [FromQuery] string? model,
        [FromQuery] string? fuelType,
        [FromQuery] int? minYear,
        [FromQuery] int? maxYear)
    {
        if (minYear.HasValue && maxYear.HasValue &&
            minYear.Value > maxYear.Value)
        {
            return BadRequest(new
            {
                message = "Minimum year cannot exceed maximum year."
            });
        }

        if (minYear < 1886 || maxYear < 1886)
        {
            return BadRequest(new
            {
                message = "Invalid manufacture year."
            });
        }

        return Ok(await _repository.SearchAsync(
            make, model, fuelType, minYear, maxYear));
    }

    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var vehicle = await _repository.GetByIdAsync(id);

        if (vehicle == null)
            return NotFound(new
            {
                message = "Vehicle not found."
            });

        return Ok(vehicle);
    }

    [Authorize(Policy = "VehicleManagement")]
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] VehicleRequestDto request)
    {
        var error = ValidateVehicle(request);

        if (error != null)
            return BadRequest(new { message = error });

        try
        {
            var vehicleId =
                await _repository.CreateAsync(request);

            return CreatedAtAction(
                nameof(GetById),
                new { id = vehicleId },
                new
                {
                    vehicleId,
                    message = "Vehicle created successfully."
                });
        }
        catch (MySqlException ex) when (ex.Number == 1062)
        {
            return Conflict(new
            {
                message = "Registration or chassis number already exists."
            });
        }
        catch (MySqlException ex) when (ex.Number == 1452)
        {
            return BadRequest(new
            {
                message = "Invalid consignor or yard location."
            });
        }
        catch (MySqlException ex) when (ex.Number == 1644)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Policy = "VehicleManagement")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] VehicleRequestDto request)
    {
        var error = ValidateVehicle(request);

        if (error != null)
            return BadRequest(new { message = error });

        try
        {
            var updated =
                await _repository.UpdateAsync(id, request);

            if (!updated)
                return NotFound(new
                {
                    message = "Vehicle not found."
                });

            return Ok(new
            {
                message = "Vehicle updated successfully."
            });
        }
        catch (MySqlException ex) when (ex.Number == 1062)
        {
            return Conflict(new
            {
                message = "Registration or chassis number already exists."
            });
        }
        catch (MySqlException ex) when (ex.Number == 1452)
        {
            return BadRequest(new
            {
                message = "Invalid consignor or yard location."
            });
        }
        catch (MySqlException ex) when (ex.Number == 1644)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Policy = "VehicleManagement")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var deleted = await _repository.DeleteAsync(id);

            if (!deleted)
                return NotFound(new
                {
                    message = "Vehicle not found."
                });

            return Ok(new
            {
                message = "Vehicle deleted successfully."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1451 ||
                  ex.Number == 1644)
        {
            return Conflict(new
            {
                message = "Vehicle cannot be deleted because it is linked to another record."
            });
        }
    }

    private static string? ValidateVehicle(
        VehicleRequestDto request)
    {
        if (request.ConsignorId <= 0)
            return "A valid consignor is required.";

        if (request.YardLocationId <= 0)
            return "A valid yard location is required.";

        if (string.IsNullOrWhiteSpace(request.Make))
            return "Vehicle make is required.";

        if (string.IsNullOrWhiteSpace(request.Model))
            return "Vehicle model is required.";

        if (string.IsNullOrWhiteSpace(request.ChassisNumber))
            return "Chassis number is required.";

        if (request.Make.Trim().Length > 50 ||
            request.Model.Trim().Length > 50 ||
            request.ChassisNumber.Trim().Length > 50)
            return "Make, model and chassis number must not exceed 50 characters.";

        if (request.RegistrationNumber?.Trim().Length > 30 ||
            request.Colour?.Trim().Length > 30 ||
            request.FuelType?.Trim().Length > 30 ||
            request.Transmission?.Trim().Length > 30)
            return "Optional vehicle fields must not exceed 30 characters.";

        if (request.ManufactureYear < 1886 ||
            request.ManufactureYear > DateTime.UtcNow.Year + 1)
            return "Invalid manufacture year.";

        if (request.MileageKm < 0)
            return "Mileage cannot be negative.";

        return null;
    }
}