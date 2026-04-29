using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BloodBankAPI.Models
{
    public class MatchingRequest
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int BloodRequestId { get; set; }

        [Required]
        public int DonorId { get; set; }

        [MaxLength(20)]
        public string Status { get; set; } = "Pending"; // Pending, Accepted, Declined, Expired

        public DateTime? RespondedAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime ExpiresAt { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }

        [ForeignKey("BloodRequestId")]
        public virtual BloodRequest? BloodRequest { get; set; }

        [ForeignKey("DonorId")]
        public virtual Donor? Donor { get; set; }
    }
}