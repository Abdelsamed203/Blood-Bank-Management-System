using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BloodBankAPI.Models
{
    public class DonorCheckIn
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int DonorId { get; set; }

        [Required]
        public int BloodBagId { get; set; }

        public DateTime CheckInTime { get; set; } = DateTime.UtcNow;

        [MaxLength(50)]
        public string? CheckInMethod { get; set; }

        [MaxLength(100)]
        public string? CheckedInBy { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }

        [ForeignKey("DonorId")]
        public virtual Donor? Donor { get; set; }

        [ForeignKey("BloodBagId")]
        public virtual BloodBag? BloodBag { get; set; }
    }
}