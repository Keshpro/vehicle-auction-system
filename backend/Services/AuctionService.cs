using VehicleAuction.Api.Models;
using VehicleAuction.Api.Repositories;

namespace VehicleAuction.Api.Services;

public class AuctionService
{
    private readonly AuctionRepository _repository;
    

    public AuctionService(AuctionRepository repository)
    {
        _repository = repository;
    }

    public Task<List<Auction>> GetAuctionsAsync(string? status)
    {
        return _repository.GetAllAsync(status);
    }
        public Task<AuctionDetails?> GetAuctionAsync(int id)
    {
        return _repository.GetByIdAsync(id);
    }
    // Shared create/update rules. Returns the trimmed title.
    private static string ValidateAuctionInput(string? rawTitle, DateTime startsAt, DateTime endsAt)
    {
        var title = rawTitle?.Trim() ?? string.Empty;
        if (title.Length == 0)
            throw new ArgumentException("Title is required.");
        if (title.Length > 150)
            throw new ArgumentException("Title must be at most 150 characters.");

        if (startsAt < DateTime.Now)
            throw new ArgumentException("StartsAt cannot be in the past.");

        if (endsAt <= startsAt)
            throw new ArgumentException("EndsAt must be later than StartsAt.");

        return title;
    }

        public async Task<int> CreateAuctionAsync(DTOs.CreateAuctionRequest request, int adminUserId)
    {
        var title = ValidateAuctionInput(request.Title, request.StartsAt, request.EndsAt);

        return await _repository.CreateAsync(
            title, request.Description,
            request.StartsAt, request.EndsAt, adminUserId);
    }

    // Returns false when the auction does not exist.
    // Throws ArgumentException for invalid input and InvalidOperationException
    // when the auction is not in a state that allows editing.
    public async Task<bool> UpdateAuctionAsync(int id, DTOs.UpdateAuctionRequest request, int adminUserId)
    {
        var title = ValidateAuctionInput(request.Title, request.StartsAt, request.EndsAt);

        var result = await _repository.UpdateDraftAsync(
            id, title, request.StartsAt, request.EndsAt, adminUserId);

        return result switch
        {
            UpdateAuctionResult.Updated => true,
            UpdateAuctionResult.NotFound => false,
            UpdateAuctionResult.NotDraft =>
                throw new InvalidOperationException("Only Draft auctions can be updated."),
            UpdateAuctionResult.LotsOutsideWindow =>
                throw new InvalidOperationException(
                    "Existing lots must stay inside the auction window. Adjust the lot bidding times first."),
            _ => throw new InvalidOperationException("Unexpected update result."),
        };
    }
        public async Task PublishAuctionAsync(int id, int adminUserId)
    {
        await _repository.PublishAsync(id, adminUserId);
    }
    public async Task CancelAuctionAsync(int id, int adminUserId)
    {
        await _repository.CancelAsync(id, adminUserId);
    }
   public Task<AuctionReport?> GetReportAsync(int id) => _repository.GetReportAsync(id);
    
}