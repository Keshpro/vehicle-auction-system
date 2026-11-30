using System;
using System.ComponentModel.DataAnnotations;

namespace VehicleAuction.Api.DTOs;

public class PlaceBidRequest
{
    [Required]
    [Range(typeof(decimal), "0.01", "999999999999.99")]
    public decimal Amount { get; set; }

    [Required]
    public Guid RequestId { get; set; }
}