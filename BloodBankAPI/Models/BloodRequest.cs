using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class BloodRequest
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string PatientName { get; set; } = string.Empty;  // ← Add this

        [Required]
        [MaxLength(5)]
        public string BloodType { get; set; } = string.Empty;

        [Required]
        public int Quantity { get; set; }

        [Required]
        [MaxLength(200)]
        public string HospitalName { get; set; } = string.Empty;  // ← Add this

        [MaxLength(500)]
        public string? Notes { get; set; }

        [MaxLength(20)]
        public string Status { get; set; } = "Pending";

        public DateTime RequestDate { get; set; } = DateTime.Now;
    }
}