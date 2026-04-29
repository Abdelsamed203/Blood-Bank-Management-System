using System;
using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class DonorResponse
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int MatchingRequestId { get; set; }

        [Required]
        public int DonorId { get; set; }

        [Required]
        public string Response { get; set; } = string.Empty; // Accept, Decline

        public DateTime RespondedAt { get; set; } = DateTime.UtcNow;

        [MaxLength(500)]
        public string? Message { get; set; }
    }
}