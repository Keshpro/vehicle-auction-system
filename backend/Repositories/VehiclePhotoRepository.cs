using MySqlConnector;
using VehicleAuction.Api.Models;

namespace VehicleAuction.Api.Repositories;

public class VehiclePhotoRepository
{
    private readonly string _connectionString;

    public VehiclePhotoRepository(
        IConfiguration configuration)
    {
        _connectionString =
            configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Database connection string is missing.");
    }

    // ==========================================
    // 01. GET ALL VEHICLE PHOTOS
    // ==========================================

    public async Task<List<VehiclePhoto>> GetByVehicleIdAsync(
        int vehicleId)
    {
        var photos = new List<VehiclePhoto>();

        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            SELECT
                photo_id,
                vehicle_id,
                photo_url,
                is_cover,
                display_order
            FROM vw_pair2_vehicle_gallery
            WHERE vehicle_id = @VehicleId
              AND photo_id IS NOT NULL
            ORDER BY
                is_cover DESC,
                display_order ASC,
                photo_id ASC;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@VehicleId", vehicleId);

        await using var reader =
            await command.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            photos.Add(new VehiclePhoto
            {
                PhotoId =
                    reader.GetInt32("photo_id"),

                VehicleId =
                    reader.GetInt32("vehicle_id"),

                PhotoUrl =
                    reader.GetString("photo_url"),

                IsCover =
                    reader.GetBoolean("is_cover"),

                DisplayOrder =
                    reader.GetInt32("display_order")
            });
        }

        return photos;
    }

    // ==========================================
    // 02. ADD VEHICLE PHOTO
    // STORED PROCEDURE
    // ==========================================

    public async Task<int> AddAsync(
        int vehicleId,
        string photoUrl,
        bool isCover,
        int displayOrder)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_add_photo(
                @VehicleId,
                @PhotoUrl,
                @IsCover,
                @DisplayOrder
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@VehicleId", vehicleId);

        command.Parameters.AddWithValue(
            "@PhotoUrl", photoUrl.Trim());

        command.Parameters.AddWithValue(
            "@IsCover", isCover);

        command.Parameters.AddWithValue(
            "@DisplayOrder", displayOrder);

        var result =
            await command.ExecuteScalarAsync();

        if (result == null || result == DBNull.Value)
        {
            throw new InvalidOperationException(
                "Vehicle photo creation failed.");
        }

        return Convert.ToInt32(result);
    }

    // ==========================================
    // 03. SET COVER PHOTO
    // STORED PROCEDURE + TRANSACTION
    // ==========================================

    public async Task<bool> SetCoverAsync(
        int vehicleId,
        int photoId)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            CALL sp_pair2_set_cover_photo(
                @VehicleId,
                @PhotoId
            );
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@VehicleId", vehicleId);

        command.Parameters.AddWithValue(
            "@PhotoId", photoId);

        try
        {
            await command.ExecuteNonQueryAsync();

            return true;
        }
        catch (MySqlException ex)
            when (ex.Number == 1644 &&
                  ex.Message == "Invalid vehicle photo")
        {
            return false;
        }
    }

    // ==========================================
    // 04. DELETE VEHICLE PHOTO
    // ==========================================

    public async Task<bool> DeleteAsync(
        int vehicleId,
        int photoId)
    {
        await using var connection =
            new MySqlConnection(_connectionString);

        await connection.OpenAsync();

        const string sql = """
            DELETE FROM vehicle_photos
            WHERE photo_id = @PhotoId
              AND vehicle_id = @VehicleId;
            """;

        await using var command =
            new MySqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "@PhotoId", photoId);

        command.Parameters.AddWithValue(
            "@VehicleId", vehicleId);

        var affectedRows =
            await command.ExecuteNonQueryAsync();

        return affectedRows > 0;
    }
}