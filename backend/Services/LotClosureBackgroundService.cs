using VehicleAuction.Api.Repositories;

namespace VehicleAuction.Api.Services;

public sealed class LotClosureBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<LotClosureBackgroundService> _logger;

    public LotClosureBackgroundService(
        IServiceScopeFactory scopeFactory,
        ILogger<LotClosureBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var repository = scope.ServiceProvider.GetRequiredService<LotRepository>();
                var expiredLotIds = await repository.GetExpiredLotIdsAsync();

                foreach (var lotId in expiredLotIds)
                {
                    if (stoppingToken.IsCancellationRequested) break;

                    try
                    {
                        await repository.CloseLotAsync(lotId, null, forceClose: false);
                        _logger.LogInformation("Automatically closed lot {LotId}", lotId);
                    }
                    catch (MySqlConnector.MySqlException ex) when (ex.SqlState == "45000")
                    {
                        _logger.LogWarning(ex, "Could not close lot {LotId}", lotId);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Lot closure background check failed");
            }

            await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);
        }
    }
}
