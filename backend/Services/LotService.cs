using VehicleAuction.Api.DTOs;
using VehicleAuction.Api.Models;
using VehicleAuction.Api.Repositories;

namespace VehicleAuction.Api.Services;

public class LotService
{
    private readonly LotRepository _repository;

    public LotService(LotRepository repository)
    {
        _repository = repository;
    }

   
    public async Task<List<Lot>?> GetLotsAsync(int auctionId)
    {
        if (await _repository.GetAuctionWindowAsync(auctionId) == null)
            return null;

        return await _repository.GetByAuctionAsync(auctionId);
    }

   
    public async Task<Lot> CreateLotAsync(int auctionId, CreateLotRequest request)
    {
        if (request.LotNumber <= 0)
            throw new ArgumentException("LotNumber must be greater than 0.");
        if (request.StartingPrice <= 0)
            throw new ArgumentException("StartingPrice must be greater than 0.");
        if (request.ReservePrice.HasValue && request.ReservePrice.Value < request.StartingPrice)
            throw new ArgumentException("ReservePrice must be greater than or equal to StartingPrice.");
        if (request.MinimumIncrement <= 0)
            throw new ArgumentException("MinimumIncrement must be greater than 0.");
        if (request.BiddingEndsAt <= request.BiddingStartsAt)
            throw new ArgumentException("BiddingEndsAt must be later than BiddingStartsAt.");

        var auction = await _repository.GetAuctionWindowAsync(auctionId)
            ?? throw new KeyNotFoundException($"Auction {auctionId} not found.");

        if (auction.Status != "Draft" && auction.Status != "Scheduled")
            throw new ArgumentException(
                $"Lots can only be added to Draft or Scheduled auctions (current status: {auction.Status}).");

        if (request.BiddingStartsAt < auction.StartsAt || request.BiddingEndsAt > auction.EndsAt)
            throw new ArgumentException(
                $"Lot bidding window must be inside the auction window ({auction.StartsAt:yyyy-MM-dd HH:mm} to {auction.EndsAt:yyyy-MM-dd HH:mm}).");

        if (!await _repository.VehicleExistsAsync(request.VehicleId))
            throw new KeyNotFoundException($"Vehicle {request.VehicleId} not found.");

        if (await _repository.LotNumberExistsAsync(auctionId, request.LotNumber))
            throw new ArgumentException($"Lot number {request.LotNumber} already exists in auction {auctionId}.");

        if (await _repository.VehicleInAuctionAsync(auctionId, request.VehicleId))
            throw new ArgumentException($"Vehicle {request.VehicleId} is already a lot in auction {auctionId}.");

        var lotId = await _repository.CreateAsync(
            auctionId, request.VehicleId, request.LotNumber,
            request.StartingPrice, request.ReservePrice, request.MinimumIncrement,
            request.BiddingStartsAt, request.BiddingEndsAt);

        return await _repository.GetByIdAsync(lotId)
            ?? throw new InvalidOperationException("Lot was created but could not be read back.");
    }

    public Task<LotResult> CloseLotAsync(int lotId, int? actorUserId, bool forceClose) =>
        _repository.CloseLotAsync(lotId, actorUserId, forceClose);

    public Task<LotResult?> GetLotResultAsync(int lotId) =>
        _repository.GetLotResultAsync(lotId);

    // Rules live in sp_withdraw_lot; it signals SQLSTATE 45000 on failure.
    public Task WithdrawLotAsync(int lotId, int adminUserId) =>
        _repository.WithdrawAsync(lotId, adminUserId);
}
