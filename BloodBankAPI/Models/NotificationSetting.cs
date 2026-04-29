using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BloodBankAPI.Models
{
    public class NotificationSetting
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        public bool EnableBloodRequest { get; set; } = true;

        public bool EnableLowStock { get; set; } = true;

        public bool EnableAppointment { get; set; } = true;

        public bool EnableDonationReminder { get; set; } = true;

        public bool EnableEmailNotification { get; set; } = false;

        public bool EnablePushNotification { get; set; } = true;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}