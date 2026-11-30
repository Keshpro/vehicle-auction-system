using MySqlConnector;
using VehicleAuction.Api.Models;

namespace VehicleAuction.Api.Repositories;

public class RegistrationRepository
{
    private readonly string _connectionString;

    public RegistrationRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection is not configured.");
    }

    public async Task RegisterAsync(int auctionId, int userId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand("sp_register_for_auction", connection)
        {
            CommandType = System.Data.CommandType.StoredProcedure
        };
        cmd.Parameters.AddWithValue("p_auction_id", auctionId);
        cmd.Parameters.AddWithValue("p_user_id", userId);

        await cmd.ExecuteNonQueryAsync();
    }

    public async Task<bool> AuctionExistsAsync(int auctionId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            "SELECT COUNT(*) FROM auctions WHERE auction_id = @id", connection);
        cmd.Parameters.AddWithValue("@id", auctionId);
        return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
    }

    public async Task<bool> IsRegisteredAsync(int auctionId, int userId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            @"SELECT COUNT(*) FROM auction_participations
              WHERE auction_id = @auctionId AND bidder_id = @userId",
            connection);
        cmd.Parameters.AddWithValue("@auctionId", auctionId);
        cmd.Parameters.AddWithValue("@userId", userId);
        return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
    }

    public async Task<List<Participant>> GetParticipantsAsync(int auctionId)
    {
        var participants = new List<Participant>();

        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            @"SELECT u.user_id, u.full_name, u.email, ap.registered_at, ap.status
              FROM auction_participations ap
              JOIN bidder_profiles bp ON bp.user_id = ap.bidder_id
              JOIN users u ON u.user_id = bp.user_id
              WHERE ap.auction_id = @auctionId
              ORDER BY ap.registered_at",
            connection);
        cmd.Parameters.AddWithValue("@auctionId", auctionId);

        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            participants.Add(new Participant
            {
                UserId = reader.GetInt32("user_id"),
                FullName = reader.GetString("full_name"),
                Email = reader.GetString("email"),
                RegisteredAt = reader.GetDateTime("registered_at"),
                Status = reader.GetString("status")
            });
        }

        return participants;
    }
}
