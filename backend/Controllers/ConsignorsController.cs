using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MySqlConnector;

[ApiController]
[Authorize(Policy = "VehicleManagement")]
[Route("api/consignors")]
public class ConsignorsController : ControllerBase
{
    private readonly string _connectionString;

    public ConsignorsController(IConfiguration configuration)
    {
        _connectionString =
            configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Database connection is not configured.");
    }

    // GET ALL CONSIGNORS

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var consignors = new List<object>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        await using var command = new MySqlCommand(
            "CALL sp_pair2_get_consignors();",
            connection);

        await using var reader =
            await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            consignors.Add(MapConsignor(reader));
        }

        return Ok(consignors);
    }

    // GET CONSIGNOR BY ID

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            SELECT
                c.*,
                fn_pair2_consignor_vehicle_count(
                    c.consignor_id
                ) AS total_vehicles
            FROM consignors c
            WHERE c.consignor_id = @Id;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@Id", id);

        await using var reader =
            await command.ExecuteReaderAsync();

        if (!await reader.ReadAsync())
            return NotFound(new
            {
                message = "Consignor not found."
            });

        return Ok(MapConsignor(reader));
    }

    // CREATE CONSIGNOR

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] ConsignorRequest request)
    {
        var error = ValidateRequest(request);

        if (error != null)
            return BadRequest(new { message = error });

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_add_consignor(
                @Name,
                @Phone,
                @Email,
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
                    message = "Consignor creation failed."
                });

            var consignorId = Convert.ToInt32(result);

            return CreatedAtAction(
                nameof(GetById),
                new { id = consignorId },
                new
                {
                    consignorId,
                    message = "Consignor created successfully."
                });
        }
        catch (MySqlException ex)
            when (ex.Number == 1062)
        {
            return Conflict(new
            {
                message = "Consignor details already exist."
            });
        }
    }

    // UPDATE CONSIGNOR

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] ConsignorRequest request)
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
                message = "Consignor not found."
            });

        const string sql = """
            CALL sp_pair2_update_consignor(
                @Id,
                @Name,
                @Phone,
                @Email,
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
                message = "Consignor updated successfully."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1062)
        {
            return Conflict(new
            {
                message = "Consignor details already exist."
            });
        }
    }

    // DELETE CONSIGNOR

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        if (!await ExistsAsync(connection, id))
            return NotFound(new
            {
                message = "Consignor not found."
            });

        await using var command = new MySqlCommand(
            "CALL sp_pair2_delete_consignor(@Id);",
            connection);

        command.Parameters.AddWithValue("@Id", id);

        try
        {
            await command.ExecuteNonQueryAsync();

            return Ok(new
            {
                message = "Consignor deleted successfully."
            });
        }
        catch (MySqlException ex)
            when (ex.Number == 1451 ||
                  ex.Number == 1644)
        {
            return Conflict(new
            {
                message = "Consignor cannot be deleted because vehicles are linked to this consignor."
            });
        }
    }

    // GET CONSIGNOR VEHICLES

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
                message = "Consignor not found."
            });

        const string sql = """
            SELECT
                vehicle_id,
                make,
                model,
                manufacture_year,
                registration_number,
                cover_photo,
                vehicle_age,
                yard_name
            FROM vw_pair2_vehicle_details
            WHERE consignor_id = @Id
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

                coverPhoto =
                    GetNullableString(reader, "cover_photo"),

                vehicleAge =
                    reader.GetInt32("vehicle_age"),

                yardName =
                    GetNullableString(reader, "yard_name")
            });
        }

        return Ok(vehicles);
    }

    // CHECK CONSIGNOR EXISTS

    private static async Task<bool> ExistsAsync(
        MySqlConnection connection,
        int id)
    {
        const string sql = """
            SELECT COUNT(*)
            FROM consignors
            WHERE consignor_id = @Id;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue("@Id", id);

        return Convert.ToInt64(
            await command.ExecuteScalarAsync()) > 0;
    }

    // MAP CONSIGNOR

    private static object MapConsignor(
        MySqlDataReader reader)
    {
        return new
        {
            consignorId =
                reader.GetInt32("consignor_id"),

            name =
                reader.GetString("name"),

            phone =
                GetNullableString(reader, "phone"),

            email =
                GetNullableString(reader, "email"),

            address =
                GetNullableString(reader, "address"),

            totalVehicles =
                reader.GetInt64("total_vehicles")
        };
    }

    // ADD PARAMETERS

    private static void AddParameters(
        MySqlCommand command,
        ConsignorRequest request)
    {
        command.Parameters.AddWithValue(
            "@Name", request.Name.Trim());

        command.Parameters.AddWithValue(
            "@Phone", Normalize(request.Phone));

        command.Parameters.AddWithValue(
            "@Email", Normalize(request.Email));

        command.Parameters.AddWithValue(
            "@Address", Normalize(request.Address));
    }

    // VALIDATION

    private static string? ValidateRequest(
        ConsignorRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return "Consignor name is required.";

        if (request.Name.Trim().Length > 100)
            return "Name cannot exceed 100 characters.";

        if (request.Phone?.Trim().Length > 20)
            return "Phone cannot exceed 20 characters.";

        if (request.Email?.Trim().Length > 255)
            return "Email cannot exceed 255 characters.";

        if (!string.IsNullOrWhiteSpace(request.Email) &&
            !System.Net.Mail.MailAddress.TryCreate(
                request.Email.Trim(), out _))
            return "Invalid email address.";

        if (request.Address?.Trim().Length > 255)
            return "Address cannot exceed 255 characters.";

        return null;
    }

    private static object Normalize(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? DBNull.Value
            : value.Trim();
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

public sealed class ConsignorRequest
{
    public string Name { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Email { get; set; }

    public string? Address { get; set; }
}