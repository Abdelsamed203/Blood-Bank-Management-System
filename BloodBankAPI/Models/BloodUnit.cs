using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class BloodUnit
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(5)]
        public string BloodType { get; set; } = string.Empty;

        public int Quantity { get; set; } = 0;
        public int MinimumThreshold { get; set; } = 10;
        public DateTime? LastUpdated { get; set; } = DateTime.Now;
    }
}