using System.ComponentModel.DataAnnotations;

namespace VehicleAuction.Api.DTOs;

public class CreateLotRequest
{
    [Required]
    public int VehicleId { get; set; }

    [Required]
    public int LotNumber { get; set; }

    [Required]
    public decimal StartingPrice { get; set; }

    public decimal? ReservePrice { get; set; }

    [Required]
    public decimal MinimumIncrement { get; set; }

    [Required]
    public DateTime BiddingStartsAt { get; set; }

    [Required]
    public DateTime BiddingEndsAt { get; set; }
}
