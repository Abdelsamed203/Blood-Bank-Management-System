using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class ActivityLog
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [MaxLength(100)]
        public string UserName { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string Action { get; set; } = string.Empty; // CREATE, UPDATE, DELETE, LOGIN, LOGOUT, PAGE_VIEW

        [MaxLength(50)]
        public string? ItemType { get; set; } // Donor, Request, BloodUnit, User

        [MaxLength(200)]
        public string? ItemName { get; set; }

        [MaxLength(500)]
        public string? Details { get; set; }

        [MaxLength(50)]
        public string? IpAddress { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.Now;

        // Navigation property
        public virtual User? User { get; set; }
    }
}