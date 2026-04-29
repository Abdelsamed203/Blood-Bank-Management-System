using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class EmailLog
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(200)]
        public string RecipientEmail { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? RecipientName { get; set; }

        [Required]
        [MaxLength(500)]
        public string Subject { get; set; } = string.Empty;

        public string? Body { get; set; }

        [MaxLength(50)]
        public string EmailType { get; set; } = string.Empty; // Welcome, Approval, Rejection, LowStock, NewRequest

        public int? ReferenceId { get; set; } // DonorId أو RequestId

        [MaxLength(20)]
        public string Status { get; set; } = "Sent"; // Sent, Failed, Pending

        public string? ErrorMessage { get; set; }

        public DateTime SentAt { get; set; } = DateTime.UtcNow;

        public int RetryCount { get; set; } = 0;
    }
}