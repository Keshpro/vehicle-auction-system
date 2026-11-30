using VehicleAuction.Api.Models;
using VehicleAuction.Api.Repositories;

namespace VehicleAuction.Api.Services;

public class RegistrationService
{
    private readonly RegistrationRepository _repository;

    public RegistrationService(RegistrationRepository repository)
    {
        _repository = repository;
    }

    // Rules live in sp_register_for_auction; it signals SQLSTATE 45000 on failure.
    public Task RegisterAsync(int auctionId, int userId) =>
        _repository.RegisterAsync(auctionId, userId);

    public Task<bool> IsRegisteredAsync(int auctionId, int userId) =>
        _repository.IsRegisteredAsync(auctionId, userId);

    // Returns null when the auction does not exist.
    public async Task<List<Participant>?> GetParticipantsAsync(int auctionId)
    {
        if (!await _repository.AuctionExistsAsync(auctionId))
            return null;

        return await _repository.GetParticipantsAsync(auctionId);
    }
}
