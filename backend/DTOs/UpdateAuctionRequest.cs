using System.ComponentModel.DataAnnotations;

namespace VehicleAuction.Api.DTOs;

public class UpdateAuctionRequest
{
    [Required, StringLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public DateTime StartsAt { get; set; }

    [Required]
    public DateTime EndsAt { get; set; }
}
