using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using MySqlConnector;

namespace VehicleAuction.Api.Controllers;

[ApiController]
[Authorize(Policy = "VehicleManagement")]
[Route("api/vehicle-reports")]
public class VehicleReportsController : ControllerBase
{
    private readonly string _connectionString;

    public VehicleReportsController(
        IConfiguration configuration)
    {
        _connectionString =
            configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Database connection is not configured.");
    }

    // Dashboard Summary

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        await using var command =
            new MySqlCommand(
                "CALL sp_pair2_dashboard_summary();",
                connection);

        await using var reader =
            await command.ExecuteReaderAsync();

        if (!await reader.ReadAsync())
        {
            return NotFound(new
            {
                message = "Dashboard statistics unavailable."
            });
        }

        return Ok(new
        {
            totalVehicles =
                reader.GetInt64("total_vehicles"),

            totalConsignors =
                reader.GetInt64("total_consignors"),

            totalYards =
                reader.GetInt64("total_yards"),

            totalPhotos =
                reader.GetInt64("total_photos"),

            totalBrands =
                reader.GetInt64("total_brands"),

            vehiclesInAuctions =
                reader.GetInt64("vehicles_in_auctions"),

            unassignedVehicles =
                reader.GetInt64("unassigned_vehicles")
        });
    }

    // Vehicle Brand Report

    [HttpGet("brands")]
    public async Task<IActionResult> GetBrandReport()
    {
        return Ok(await ReadReportAsync(
            "CALL sp_pair2_brand_report();"));
    }

    // Fuel Type Report

    [HttpGet("fuel-types")]
    public async Task<IActionResult> GetFuelReport()
    {
        return Ok(await ReadReportAsync(
            "CALL sp_pair2_fuel_report();"));
    }

    // Monthly Report

    [HttpGet("monthly")]
    public async Task<IActionResult> GetMonthlyReport()
    {
        return Ok(await ReadReportAsync(
            "CALL sp_pair2_monthly_report();"));
    }

    // Yard Location Report

    [HttpGet("yards")]
    public async Task<IActionResult> GetYardReport()
    {
        return Ok(await ReadReportAsync(
            "CALL sp_pair2_yard_report();"));
    }

    // Consignor Report

    [HttpGet("consignors")]
    public async Task<IActionResult> GetConsignorReport()
    {
        const string sql = """
            SELECT
                consignor_id,
                name,
                total_vehicles
            FROM vw_pair2_consignor_summary
            ORDER BY total_vehicles DESC;
            """;

        return Ok(await ReadReportAsync(sql));
    }

    // Vehicle Auction Report

    [HttpGet("auctions")]
    public async Task<IActionResult> GetAuctionReport()
    {
        const string sql = """
            SELECT *
            FROM vw_pair2_vehicle_auctions
            ORDER BY starts_at DESC;
            """;

        return Ok(await ReadReportAsync(sql));
    }

    // Vehicle Inventory

    [HttpGet("inventory")]
    public async Task<IActionResult> GetInventoryReport()
    {
        const string sql = """
            SELECT
                vehicle_id,
                make,
                model,
                manufacture_year,
                registration_number,
                mileage_km,
                fuel_type,
                transmission,
                consignor_name,
                yard_name,
                vehicle_age,
                photo_count,
                cover_photo,
                created_at
            FROM vw_pair2_vehicle_details
            ORDER BY created_at DESC;
            """;

        return Ok(await ReadReportAsync(sql));
    }

    // Common Report Reader

    private async Task<List<Dictionary<string, object?>>>
        ReadReportAsync(string sql)
    {
        var results =
            new List<Dictionary<string, object?>>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        await using var command =
            new MySqlCommand(sql, connection);

        await using var reader =
            await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            var row =
                new Dictionary<string, object?>();

            for (int i = 0; i < reader.FieldCount; i++)
            {
                var columnName =
                    ToCamelCase(reader.GetName(i));

                row[columnName] =
                    reader.IsDBNull(i)
                        ? null
                        : reader.GetValue(i);
            }

            results.Add(row);
        }

        return results;
    }

    // Convert SQL Column Names

    private static string ToCamelCase(string value)
    {
        var parts = value.Split(
            '_',
            StringSplitOptions.RemoveEmptyEntries);

        if (parts.Length == 0)
        {
            return value;
        }

        return parts[0].ToLowerInvariant() +
            string.Concat(
                parts.Skip(1).Select(part =>
                    char.ToUpperInvariant(part[0]) +
                    part.Substring(1).ToLowerInvariant()));
    }
}