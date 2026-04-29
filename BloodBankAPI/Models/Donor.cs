using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class Donor
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [EmailAddress]
        [MaxLength(100)]
        public string? Email { get; set; }

        [Required]
        [MaxLength(5)]
        public string BloodType { get; set; } = string.Empty;

        [Phone]
        [MaxLength(20)]
        public string? Phone { get; set; }

        // عدد التبرعات - nullable عشان لو لسه متبرعش
        public int? DonationsCount { get; set; } = 0;

        // الحالة (نشط/غير نشط)
        public bool Status { get; set; } = true;

        // تاريخ آخر تبرع
        public DateTime? LastDonationDate { get; set; }

        // تاريخ التسجيل في النظام
        public DateTime? CreatedAt { get; set; } = DateTime.Now;
    }
}