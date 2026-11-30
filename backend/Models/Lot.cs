namespace VehicleAuction.Api.Models;


public class Lot
{
    public int LotId { get; set; }
    public int AuctionId { get; set; }
    public int LotNumber { get; set; }
    public int VehicleId { get; set; }
    public string VehicleLabel { get; set; } = string.Empty;
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int ManufactureYear { get; set; }
    public decimal StartingPrice { get; set; }
    public decimal? ReservePrice { get; set; }
    public decimal MinimumIncrement { get; set; }
    public DateTime BiddingStartsAt { get; set; }
    public DateTime BiddingEndsAt { get; set; }

    
    public string Status { get; set; } = string.Empty;
}

public class AuctionWindow
{
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public string Status { get; set; } = string.Empty;
}
