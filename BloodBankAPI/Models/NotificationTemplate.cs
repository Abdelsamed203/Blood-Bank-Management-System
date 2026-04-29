using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class NotificationTemplate
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(50)]
        public string Type { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string TitleTemplate { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string MessageTemplate { get; set; } = string.Empty;

        [MaxLength(100)]
        public string Icon { get; set; } = "🔔";
    }
}