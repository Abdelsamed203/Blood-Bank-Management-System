// Models/Appointment.cs
using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class Appointment
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int DonorId { get; set; }

        [Required]
        [MaxLength(10)]
        public string BloodType { get; set; } = string.Empty;

        [Required]
        public DateTime AppointmentDate { get; set; }

        [Required]
        [MaxLength(10)]
        public string Time { get; set; } = string.Empty;

        [MaxLength(50)]
        public string Status { get; set; } = "pending"; // pending, confirmed, completed, cancelled

        [MaxLength(500)]
        public string? Notes { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        // العلاقة مع المتبرع
        public virtual Donor? Donor { get; set; }
    }
}