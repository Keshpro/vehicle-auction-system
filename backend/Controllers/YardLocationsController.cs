using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MySqlConnector;

[ApiController]
[Authorize(Policy = "VehicleManagement")]
[Route("api/yard-locations")]
public class YardLocationsController : ControllerBase
{
    private readonly string _connectionString;

    public YardLocationsController(
        IConfiguration configuration)
    {
        _connectionString =
            configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Database connection is not configured.");
    }

    // GET ALL YARD LOCATIONS

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var locations = new List<object>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        await using var command = new MySqlCommand(
            "CALL sp_pair2_get_yards();",
            connection);

        await using var reader =
            await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            locations.Add(MapYard(reader));
        }

        return Ok(locations);
    }

    // GET YARD LOCATION BY ID

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            SELECT
                y.*,
                fn_pair2_yard_vehicle_count(
                    y.yard_location_id
                ) AS total_vehicles
            FROM yard_locations y
            WHERE y.yard_location_id = @Id;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@Id", id);

        await using var reader =
            await command.ExecuteReaderAsync();

        if (!await reader.ReadAsync())
            return NotFound(new
            {
                message = "Yard location not found."
            });

        return Ok(MapYard(reader));
    }

    // CREATE YARD LOCATION

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] YardLocationRequest request)
    {
        var error = ValidateRequest(request);

        if (error != null)
            return BadRequest(new { message = error });

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_add_yard(
                @LocationName,
                @Address
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        AddParameters(command, request);

        try
        {
            var result =
                await command.ExecuteScalarAsync();

            if (result == null || result == DBNull.Value)
                return StatusCode(500, new
                {
                    message = "Yard location creation failed."
                });

            var yardLocationId = Convert.ToInt32(result);

            return CreatedAtAction(
                nameof(GetById),
                new { id = yardLocationId },
                new
                {
                    yardLocationId,
                    message = "Yard location created successfully."
                });
        }
        catch (MySqlException ex)
            when (ex.Number == 1062)
        {
            return Conflict(new
            {
                message = "Yard location already exists."
            });
        }
    }

    // UPDATE YARD LOCATION

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] YardLocationRequest request)
    {
        var error = ValidateRequest(request);

        if (error != null)
            return BadRequest(new { message = error });

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        if (!await ExistsAsync(connection, id))
            return NotFound(new
            {
                message = "Yard location not found."
            });

        const string sql = """
            CALL sp_pair2_update_yard(
                @Id,
                @LocationName,
                @Address
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@Id", id);

        AddParameters(command, request);

        try
        {
            await command.ExecuteNonQueryAsync();

            return Ok(new
            {
                message = "Yard location updated successfully."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1062)
        {
            return Conflict(new
            {
                message = "Yard location already exists."
            });
        }
    }

    // DELETE YARD LOCATION

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        if (!await ExistsAsync(connection, id))
            return NotFound(new
            {
                message = "Yard location not found."
            });

        await using var command = new MySqlCommand(
            "CALL sp_pair2_delete_yard(@Id);",
            connection);

        command.Parameters.AddWithValue("@Id", id);

        try
        {
            await command.ExecuteNonQueryAsync();

            return Ok(new
            {
                message = "Yard location deleted successfully."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1451 ||
                  ex.Number == 1644)
        {
            return Conflict(new
            {
                message = "Yard location cannot be deleted because vehicles are assigned to it."
            });
        }
    }

    // GET VEHICLES AT YARD LOCATION

    [HttpGet("{id:int}/vehicles")]
    public async Task<IActionResult> GetVehicles(int id)
    {
        var vehicles = new List<object>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        if (!await ExistsAsync(connection, id))
            return NotFound(new
            {
                message = "Yard location not found."
            });

        const string sql = """
            SELECT
                vehicle_id,
                make,
                model,
                manufacture_year,
                registration_number,
                consignor_name,
                vehicle_age,
                cover_photo
            FROM vw_pair2_vehicle_details
            WHERE yard_location_id = @Id
            ORDER BY vehicle_id DESC;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@Id", id);

        await using var reader =
            await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            vehicles.Add(new
            {
                vehicleId =
                    reader.GetInt32("vehicle_id"),

                make =
                    reader.GetString("make"),

                model =
                    reader.GetString("model"),

                manufactureYear =
                    reader.GetInt32("manufacture_year"),

                registrationNumber =
                    GetNullableString(
                        reader, "registration_number"),

                consignorName =
                    GetNullableString(
                        reader, "consignor_name"),

                vehicleAge =
                    reader.GetInt32("vehicle_age"),

                coverPhoto =
                    GetNullableString(reader, "cover_photo")
            });
        }

        return Ok(vehicles);
    }

    // TRANSFER VEHICLE

    [HttpPut("transfer")]
    public async Task<IActionResult> TransferVehicle(
        [FromBody] VehicleTransferRequest request)
    {
        if (request.VehicleId <= 0 ||
            request.NewYardLocationId <= 0)
            return BadRequest(new
            {
                message = "Invalid vehicle or yard location ID."
            });

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        if (!await ExistsAsync(
            connection,
            request.NewYardLocationId))
            return NotFound(new
            {
                message = "Destination yard location not found."
            });

        const string checkSql = """
            SELECT COUNT(*)
            FROM vehicles
            WHERE vehicle_id = @VehicleId;
            """;

        await using var checkCommand =
            new MySqlCommand(checkSql, connection);

        checkCommand.Parameters.AddWithValue(
            "@VehicleId", request.VehicleId);

        var exists = Convert.ToInt64(
            await checkCommand.ExecuteScalarAsync()) > 0;

        if (!exists)
            return NotFound(new
            {
                message = "Vehicle not found."
            });

        const string sql = """
            CALL sp_pair2_transfer_vehicle(
                @VehicleId,
                @NewYardId
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@VehicleId", request.VehicleId);

        command.Parameters.AddWithValue(
            "@NewYardId", request.NewYardLocationId);

        try
        {
            await command.ExecuteNonQueryAsync();

            return Ok(new
            {
                vehicleId = request.VehicleId,

                newYardLocationId =
                    request.NewYardLocationId,

                message = "Vehicle transferred successfully."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1452)
        {
            return BadRequest(new
            {
                message = "Invalid destination yard location."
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

    // CHECK YARD EXISTS

    private static async Task<bool> ExistsAsync(
        MySqlConnection connection,
        int id)
    {
        const string sql = """
            SELECT COUNT(*)
            FROM yard_locations
            WHERE yard_location_id = @Id;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@Id", id);

        return Convert.ToInt64(
            await command.ExecuteScalarAsync()) > 0;
    }

    // MAP YARD LOCATION

    private static object MapYard(MySqlDataReader reader)
    {
        return new
        {
            yardLocationId =
                reader.GetInt32("yard_location_id"),

            locationName =
                reader.GetString("location_name"),

            address =
                GetNullableString(reader, "address"),

            totalVehicles =
                reader.GetInt64("total_vehicles")
        };
    }

    // ADD PARAMETERS

    private static void AddParameters(
        MySqlCommand command,
        YardLocationRequest request)
    {
        command.Parameters.AddWithValue(
            "@LocationName",
            request.LocationName.Trim());

        command.Parameters.AddWithValue(
            "@Address",
            string.IsNullOrWhiteSpace(request.Address)
                ? DBNull.Value
                : request.Address.Trim());
    }

    // VALIDATION

    private static string? ValidateRequest(
        YardLocationRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.LocationName))
            return "Yard location name is required.";

        if (request.LocationName.Trim().Length > 100)
            return "Location name cannot exceed 100 characters.";

        if (request.Address?.Trim().Length > 255)
            return "Address cannot exceed 255 characters.";

        return null;
    }

    private static string? GetNullableString(
        MySqlDataReader reader,
        string column)
    {
        return reader.IsDBNull(reader.GetOrdinal(column))
            ? null
            : reader.GetString(column);
    }
}

public sealed class YardLocationRequest
{
    public string LocationName { get; set; } =
        string.Empty;

    public string? Address { get; set; }
}

public sealed class VehicleTransferRequest
{
    public int VehicleId { get; set; }

    public int NewYardLocationId { get; set; }
}