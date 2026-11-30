namespace VehicleAuction.Api.Models;

// A bidder registered for an auction (auction_participations + users).
public class Participant
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public DateTime RegisteredAt { get; set; }
    public string Status { get; set; } = string.Empty;
}
