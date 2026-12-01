
using System.Data;
using MySqlConnector;
using VehicleAuction.Api.Models;

namespace VehicleAuction.Api.Repositories;

public class LotRepository
{
    private readonly string _connectionString;

    private const string SelectLotSql =
        @"SELECT l.lot_id, l.auction_id, l.lot_number, l.vehicle_id,
                 v.make, v.model, v.manufacture_year,
                 l.starting_price, l.reserve_price, l.minimum_increment,
                 l.bidding_starts_at, l.bidding_ends_at,
                 fn_lot_current_status(l.lot_id) AS current_status
          FROM vehicle_lots l
          JOIN vehicles v ON v.vehicle_id = l.vehicle_id";

    public LotRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection is not configured.");
    }

    public async Task<AuctionWindow?> GetAuctionWindowAsync(int auctionId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            "SELECT starts_at, ends_at, status FROM auctions WHERE auction_id = @id", connection);

        cmd.Parameters.AddWithValue("@id", auctionId);

        await using var reader = await cmd.ExecuteReaderAsync();

        if (!await reader.ReadAsync()) return null;

        return new AuctionWindow
        {
            StartsAt = reader.GetDateTime("starts_at"),
            EndsAt = reader.GetDateTime("ends_at"),
            Status = reader.GetString("status")
        };
    }

    public async Task<bool> VehicleExistsAsync(int vehicleId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            "SELECT COUNT(*) FROM vehicles WHERE vehicle_id = @id", connection);

        cmd.Parameters.AddWithValue("@id", vehicleId);

        return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
    }

    public async Task<bool> LotNumberExistsAsync(int auctionId, int lotNumber)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            "SELECT COUNT(*) FROM vehicle_lots WHERE auction_id = @auctionId AND lot_number = @lotNumber",
            connection);

        cmd.Parameters.AddWithValue("@auctionId", auctionId);
        cmd.Parameters.AddWithValue("@lotNumber", lotNumber);

        return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
    }

    public async Task<bool> VehicleInAuctionAsync(int auctionId, int vehicleId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            "SELECT COUNT(*) FROM vehicle_lots WHERE auction_id = @auctionId AND vehicle_id = @vehicleId",
            connection);

        cmd.Parameters.AddWithValue("@auctionId", auctionId);
        cmd.Parameters.AddWithValue("@vehicleId", vehicleId);

        return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
    }

    public async Task<List<Lot>> GetByAuctionAsync(int auctionId)
    {
        var lots = new List<Lot>();

        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            SelectLotSql + " WHERE l.auction_id = @auctionId ORDER BY l.lot_number",
            connection);

        cmd.Parameters.AddWithValue("@auctionId", auctionId);

        await using var reader = await cmd.ExecuteReaderAsync();

        while (await reader.ReadAsync())
            lots.Add(MapLot(reader));

        return lots;
    }

    public async Task<Lot?> GetByIdAsync(int lotId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand(
            SelectLotSql + " WHERE l.lot_id = @lotId", connection);

        cmd.Parameters.AddWithValue("@lotId", lotId);

        await using var reader = await cmd.ExecuteReaderAsync();

        return await reader.ReadAsync() ? MapLot(reader) : null;
    }

    public async Task<int> CreateAsync(
        int auctionId,
        int vehicleId,
        int lotNumber,
        decimal startingPrice,
        decimal? reservePrice,
        decimal minimumIncrement,
        DateTime biddingStartsAt,
        DateTime biddingEndsAt)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        var sql = @"INSERT INTO vehicle_lots
                        (auction_id, vehicle_id, lot_number, starting_price, reserve_price,
                         minimum_increment, bidding_starts_at, bidding_ends_at)
                    VALUES (@auctionId, @vehicleId, @lotNumber, @startingPrice, @reservePrice,
                            @minimumIncrement, @biddingStartsAt, @biddingEndsAt);
                    SELECT LAST_INSERT_ID();";

        await using var cmd = new MySqlCommand(sql, connection);

        cmd.Parameters.AddWithValue("@auctionId", auctionId);
        cmd.Parameters.AddWithValue("@vehicleId", vehicleId);
        cmd.Parameters.AddWithValue("@lotNumber", lotNumber);
        cmd.Parameters.AddWithValue("@startingPrice", startingPrice);
        cmd.Parameters.AddWithValue("@reservePrice", (object?)reservePrice ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@minimumIncrement", minimumIncrement);
        cmd.Parameters.AddWithValue("@biddingStartsAt", biddingStartsAt);
        cmd.Parameters.AddWithValue("@biddingEndsAt", biddingEndsAt);

        return Convert.ToInt32(await cmd.ExecuteScalarAsync());
    }

    public async Task<List<int>> GetExpiredLotIdsAsync()
    {
        var lotIds = new List<int>();

        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        const string sql = @"
            SELECT l.lot_id
            FROM vehicle_lots l
            WHERE l.bidding_ends_at <= NOW()
              AND l.status NOT IN ('Closed', 'Withdrawn')
              AND NOT EXISTS (
                  SELECT 1
                  FROM lot_results r
                  WHERE r.lot_id = l.lot_id
              )
            ORDER BY l.bidding_ends_at;";

        await using var cmd = new MySqlCommand(sql, connection);
        await using var reader = await cmd.ExecuteReaderAsync();

        while (await reader.ReadAsync())
            lotIds.Add(reader.GetInt32("lot_id"));

        return lotIds;
    }

    public async Task<LotResult> CloseLotAsync(
        int lotId, int? actorUserId, bool forceClose)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand("sp_close_lot", connection)
        {
            CommandType = CommandType.StoredProcedure
        };

        cmd.Parameters.AddWithValue("p_lot_id", lotId);
        cmd.Parameters.AddWithValue("p_actor_user_id",
            (object?)actorUserId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("p_force_close", forceClose);

        await cmd.ExecuteNonQueryAsync();

        return await GetLotResultAsync(lotId)
            ?? throw new InvalidOperationException("Lot result was not created.");
    }

    public async Task<LotResult?> GetLotResultAsync(int lotId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        const string sql = @"
            SELECT lot_id, winning_bid_id, result_status, closed_at
            FROM lot_results
            WHERE lot_id = @lotId";

        await using var cmd = new MySqlCommand(sql, connection);
        cmd.Parameters.AddWithValue("@lotId", lotId);

        await using var reader = await cmd.ExecuteReaderAsync();

        if (!await reader.ReadAsync())
            return null;

        return new LotResult
        {
            LotId = reader.GetInt32("lot_id"),
            WinningBidId = reader.IsDBNull(reader.GetOrdinal("winning_bid_id"))
                ? null
                : reader.GetInt32("winning_bid_id"),
            ResultStatus = reader.GetString("result_status"),
            ClosedAt = reader.GetDateTime("closed_at")
        };
    }

    public async Task WithdrawAsync(int lotId, int actorUserId)
    {
        await using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var cmd = new MySqlCommand("sp_withdraw_lot", connection)
        {
            CommandType = CommandType.StoredProcedure
        };

        cmd.Parameters.AddWithValue("p_lot_id", lotId);
        cmd.Parameters.AddWithValue("p_actor", actorUserId);

        await cmd.ExecuteNonQueryAsync();
    }

    private static Lot MapLot(MySqlDataReader reader)
    {
        var make = reader.GetString("make");
        var model = reader.GetString("model");
        var year = reader.GetInt32("manufacture_year");

        return new Lot
        {
            LotId = reader.GetInt32("lot_id"),
            AuctionId = reader.GetInt32("auction_id"),
            LotNumber = reader.GetInt32("lot_number"),
            VehicleId = reader.GetInt32("vehicle_id"),
            Make = make,
            Model = model,
            ManufactureYear = year,
            VehicleLabel = $"{year} {make} {model}",
            StartingPrice = reader.GetDecimal("starting_price"),
            ReservePrice = reader.IsDBNull(reader.GetOrdinal("reserve_price"))
                ? null : reader.GetDecimal("reserve_price"),
            MinimumIncrement = reader.GetDecimal("minimum_increment"),
            BiddingStartsAt = reader.GetDateTime("bidding_starts_at"),
            BiddingEndsAt = reader.GetDateTime("bidding_ends_at"),
            Status = reader.GetString("current_status")
        };
    }
}
