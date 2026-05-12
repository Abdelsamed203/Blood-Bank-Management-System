using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }

        public DbSet<Donor> Donors { get; set; }
        public DbSet<BloodUnit> BloodUnits { get; set; }
        public DbSet<BloodRequest> BloodRequests { get; set; }
        public DbSet<ActivityLog> ActivityLogs { get; set; }
        public DbSet<HospitalStats> HospitalStats { get; set; }
        public DbSet<Appointment> Appointments { get; set; }
        // أضف الأسطر دي جوه الـ AppDbContext
        public DbSet<EmailLog> EmailLogs { get; set; }
        public DbSet<EmailSetting> EmailSettings { get; set; }
        public DbSet<UserNotification> UserNotifications { get; set; }
        public DbSet<NotificationSetting> NotificationSettings { get; set; }
        public DbSet<PushSubscription> PushSubscriptions { get; set; }
        public DbSet<NotificationTemplate> NotificationTemplates { get; set; }
        public DbSet<MatchingRequest> MatchingRequests { get; set; }
        public DbSet<DonorResponse> DonorResponses { get; set; }
        public DbSet<BloodBag> BloodBags { get; set; }
        public DbSet<DonorCheckIn> DonorCheckIns { get; set; }
    }
}
