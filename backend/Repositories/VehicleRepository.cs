using MySqlConnector;
using VehicleAuction.Api.DTOs;
using VehicleAuction.Api.Models;

namespace VehicleAuction.Api.Repositories;

public class VehicleRepository
{
    private readonly string _connectionString;

    public VehicleRepository(IConfiguration configuration)
    {
        _connectionString =
            configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Database connection string is missing.");
    }

    // ==========================================
    // 01. GET ALL VEHICLES
    // ==========================================

    public async Task<List<Vehicle>> GetAllAsync()
    {
        const string sql = """
            SELECT *
            FROM vw_pair2_vehicle_details
            ORDER BY vehicle_id DESC;
            """;

        return await ReadVehiclesAsync(sql);
    }

    // ==========================================
    // 02. SEARCH AND FILTER VEHICLES
    // ==========================================

    public async Task<List<Vehicle>> SearchAsync(
        string? make,
        string? model,
        string? fuelType,
        int? minYear,
        int? maxYear)
    {
        const string sql = """
            SELECT *
            FROM vw_pair2_vehicle_details
            WHERE
                (@Make IS NULL OR make = @Make)
                AND
                (@Model IS NULL OR model LIKE @Model)
                AND
                (@FuelType IS NULL OR fuel_type = @FuelType)
                AND
                (@MinYear IS NULL OR manufacture_year >= @MinYear)
                AND
                (@MaxYear IS NULL OR manufacture_year <= @MaxYear)
            ORDER BY vehicle_id DESC;
            """;

        return await ReadVehiclesAsync(sql, command =>
        {
            command.Parameters.AddWithValue(
                "@Make", Normalize(make));

            command.Parameters.AddWithValue(
                "@Model",
                string.IsNullOrWhiteSpace(model)
                    ? DBNull.Value
                    : $"%{model.Trim()}%");

            command.Parameters.AddWithValue(
                "@FuelType", Normalize(fuelType));

            command.Parameters.AddWithValue(
                "@MinYear",
                (object?)minYear ?? DBNull.Value);

            command.Parameters.AddWithValue(
                "@MaxYear",
                (object?)maxYear ?? DBNull.Value);
        });
    }

    // ==========================================
    // 03. GET VEHICLE BY ID
    // ==========================================

    public async Task<Vehicle?> GetByIdAsync(int id)
    {
        const string sql = """
            SELECT *
            FROM vw_pair2_vehicle_details
            WHERE vehicle_id = @VehicleId;
            """;

        var vehicles = await ReadVehiclesAsync(
            sql,
            command =>
            {
                command.Parameters.AddWithValue(
                    "@VehicleId", id);
            });

        return vehicles.FirstOrDefault();
    }

    // ==========================================
    // 04. CREATE VEHICLE
    // STORED PROCEDURE
    // ==========================================

    public async Task<int> CreateAsync(
        VehicleRequestDto vehicle)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_add_vehicle(
                @ConsignorId,
                @YardLocationId,
                @RegistrationNumber,
                @ChassisNumber,
                @Make,
                @Model,
                @ManufactureYear,
                @Colour,
                @MileageKm,
                @FuelType,
                @Transmission,
                @Description
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        AddVehicleParameters(command, vehicle);

        var result = await command.ExecuteScalarAsync();

        if (result == null || result == DBNull.Value)
        {
            throw new InvalidOperationException(
                "Vehicle creation failed.");
        }

        return Convert.ToInt32(result);
    }

    // ==========================================
    // 05. UPDATE VEHICLE
    // STORED PROCEDURE
    // ==========================================

    public async Task<bool> UpdateAsync(
        int id,
        VehicleRequestDto vehicle)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_update_vehicle(
                @VehicleId,
                @ConsignorId,
                @YardLocationId,
                @RegistrationNumber,
                @ChassisNumber,
                @Make,
                @Model,
                @ManufactureYear,
                @Colour,
                @MileageKm,
                @FuelType,
                @Transmission,
                @Description
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@VehicleId", id);

        AddVehicleParameters(command, vehicle);

        try
        {
            await command.ExecuteNonQueryAsync();

            return true;
        }
        catch (MySqlException ex)
            when (ex.Number == 1644 &&
                  ex.Message == "Vehicle not found")
        {
            return false;
        }
    }

    // ==========================================
    // 06. DELETE VEHICLE
    // STORED PROCEDURE + TRANSACTION
    // ==========================================

    public async Task<bool> DeleteAsync(int id)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_delete_vehicle(@VehicleId);
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@VehicleId", id);

        try
        {
            await command.ExecuteNonQueryAsync();

            return true;
        }
        catch (MySqlException ex)
            when (ex.Number == 1644 &&
                  ex.Message == "Vehicle not found")
        {
            return false;
        }
    }

    // ==========================================
    // 07. COMMON VEHICLE READ METHOD
    // ==========================================

    private async Task<List<Vehicle>> ReadVehiclesAsync(
        string sql,
        Action<MySqlCommand>? configure = null)
    {
        var vehicles = new List<Vehicle>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        await using var command =
            new MySqlCommand(sql, connection);

        configure?.Invoke(command);

        await using var reader =
            await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            vehicles.Add(MapVehicle(reader));
        }

        return vehicles;
    }

    // ==========================================
    // 08. SQL PARAMETER MANAGEMENT
    // ==========================================

    private static void AddVehicleParameters(
        MySqlCommand command,
        VehicleRequestDto vehicle)
    {
        command.Parameters.AddWithValue(
            "@ConsignorId",
            vehicle.ConsignorId);

        command.Parameters.AddWithValue(
            "@YardLocationId",
            vehicle.YardLocationId);

        command.Parameters.AddWithValue(
            "@RegistrationNumber",
            Normalize(vehicle.RegistrationNumber));

        command.Parameters.AddWithValue(
            "@ChassisNumber",
            vehicle.ChassisNumber.Trim());

        command.Parameters.AddWithValue(
            "@Make",
            vehicle.Make.Trim());

        command.Parameters.AddWithValue(
            "@Model",
            vehicle.Model.Trim());

        command.Parameters.AddWithValue(
            "@ManufactureYear",
            vehicle.ManufactureYear);

        command.Parameters.AddWithValue(
            "@Colour",
            Normalize(vehicle.Colour));

        command.Parameters.AddWithValue(
            "@MileageKm",
            (object?)vehicle.MileageKm ?? DBNull.Value);

        command.Parameters.AddWithValue(
            "@FuelType",
            Normalize(vehicle.FuelType));

        command.Parameters.AddWithValue(
            "@Transmission",
            Normalize(vehicle.Transmission));

        command.Parameters.AddWithValue(
            "@Description",
            Normalize(vehicle.Description));
    }

    // ==========================================
    // 09. NORMALIZE OPTIONAL VALUES
    // ==========================================

    private static object Normalize(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? DBNull.Value
            : value.Trim();
    }

    // ==========================================
    // 10. MAP DATABASE RECORD TO MODEL
    // ==========================================

    private static Vehicle MapVehicle(
        MySqlDataReader reader)
    {
        return new Vehicle
        {
            VehicleId =
                reader.GetInt32("vehicle_id"),

            ConsignorId =
                reader.GetInt32("consignor_id"),

            YardLocationId =
                reader.GetInt32("yard_location_id"),

            RegistrationNumber =
                GetNullableString(
                    reader, "registration_number"),

            ChassisNumber =
                reader.GetString("chassis_number"),

            Make =
                reader.GetString("make"),

            Model =
                reader.GetString("model"),

            ManufactureYear =
                reader.GetInt32("manufacture_year"),

            Colour =
                GetNullableString(reader, "colour"),

            MileageKm =
                reader.IsDBNull(
                    reader.GetOrdinal("mileage_km"))
                    ? null
                    : reader.GetInt32("mileage_km"),

            FuelType =
                GetNullableString(reader, "fuel_type"),

            Transmission =
                GetNullableString(reader, "transmission"),

            Description =
                GetNullableString(reader, "description"),

            CreatedAt =
                reader.GetDateTime("created_at")
        };
    }

    private static string? GetNullableString(
        MySqlDataReader reader,
        string columnName)
    {
        return reader.IsDBNull(
            reader.GetOrdinal(columnName))
                ? null
                : reader.GetString(columnName);
    }
}