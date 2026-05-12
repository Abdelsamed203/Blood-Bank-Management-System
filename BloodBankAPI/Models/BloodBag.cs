using System;
using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class BloodBag
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int DonorId { get; set; }

        [Required]
        [MaxLength(50)]
        public string BagNumber { get; set; } = string.Empty; // QR Code content

        [Required]
        [MaxLength(5)]
        public string BloodType { get; set; } = string.Empty;

        public int Quantity { get; set; } = 1; // Usually 450ml = 1 unit

        public DateTime DonationDate { get; set; } = DateTime.UtcNow;

        public DateTime ExpiryDate { get; set; }

        [MaxLength(20)]
        public string Status { get; set; } = "Available"; // Available, Used, Expired, Quarantine

        public int? UsedForRequestId { get; set; }

        public DateTime? UsedAt { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }

        // Navigation properties
        public virtual Donor? Donor { get; set; }
        public virtual BloodRequest? UsedForRequest { get; set; }
    }
}