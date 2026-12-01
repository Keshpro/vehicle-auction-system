namespace VehicleAuction.Api.Models;

public sealed class LotResult
{
    public int LotId { get; set; }
    public int? WinningBidId { get; set; }
    public string ResultStatus { get; set; } = string.Empty;
    public DateTime ClosedAt { get; set; }
}
