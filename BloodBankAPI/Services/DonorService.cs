using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using BloodBankAPI.Hubs;           // Add this
using Microsoft.AspNetCore.SignalR; // Add this
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class DonorService : IDonorService
    {
        private readonly AppDbContext _context;
        private readonly INotificationService _notificationService;
        private readonly IHubContext<NotificationHub> _hubContext;  // Add this

        public DonorService(AppDbContext context, INotificationService notificationService, IHubContext<NotificationHub> hubContext)  // Add hubContext parameter
        {
            _context = context;
            _notificationService = notificationService;
            _hubContext = hubContext;  // Add this
        }

        public async Task<List<Donor>> GetAllAsync(int page, int pageSize, string? bloodType, string? status, string? search)
        {
            var query = _context.Donors.AsQueryable();

            if (!string.IsNullOrEmpty(bloodType))
            {
                query = query.Where(x => x.BloodType == bloodType);
            }

            if (!string.IsNullOrEmpty(status))
            {
                bool isActive = status == "active";
                query = query.Where(x => x.Status == isActive);
            }

            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(x =>
                    x.Name.Contains(search) ||
                    (x.Phone != null && x.Phone.Contains(search))
                );
            }

            return await query
                .OrderByDescending(x => x.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> GetTotalCountAsync(string? bloodType, string? status, string? search)
        {
            var query = _context.Donors.AsQueryable();

            if (!string.IsNullOrEmpty(bloodType))
            {
                query = query.Where(x => x.BloodType == bloodType);
            }

            if (!string.IsNullOrEmpty(status))
            {
                bool isActive = status == "active";
                query = query.Where(x => x.Status == isActive);
            }

            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(x =>
                    x.Name.Contains(search) ||
                    (x.Phone != null && x.Phone.Contains(search))
                );
            }

            return await query.CountAsync();
        }

        public async Task<object> GetStatsAsync()
        {
            var totalDonors = await _context.Donors.CountAsync();
            var activeDonors = await _context.Donors.CountAsync(x => x.Status == true);
            var totalDonations = await _context.Donors.SumAsync(x => x.DonationsCount ?? 0);

            var firstDayOfMonth = DateTime.SpecifyKind(
     new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1),
     DateTimeKind.Utc
 );
            var monthlyDonations = await _context.Donors
                .Where(x => x.LastDonationDate >= firstDayOfMonth)
                .SumAsync(x => x.DonationsCount ?? 0);

            return new
            {
                totalDonors,
                activeDonors,
                totalDonations,
                monthlyDonations
            };
        }

        public async Task<Donor?> GetByIdAsync(int id)
        {
            return await _context.Donors.FindAsync(id);
        }

        public async Task<Donor> AddAsync(Donor donor)
        {
            donor.Status = true;
            donor.CreatedAt = DateTime.UtcNow;
            donor.DonationsCount = donor.DonationsCount ?? 0;

            // ✅ تحويل التاريخ لـ UTC
            if (donor.LastDonationDate.HasValue)
            {
                donor.LastDonationDate = DateTime.SpecifyKind(
                    donor.LastDonationDate.Value,
                    DateTimeKind.Utc
                );
            }

            _context.Donors.Add(donor);
            await _context.SaveChangesAsync();

            await _notificationService.SendToRole(
                role: "Admin",
                title: "New Donor Registered",
                message: $"{donor.Name} registered as a new donor with blood type {donor.BloodType}",
                type: "success",
                link: "/donors.html"
            );

            await _hubContext.Clients.All.SendAsync("ReceiveNotification", new
            {
                id = 0,
                title = "New Donor Registered",
                message = $"{donor.Name} registered as a new donor with blood type {donor.BloodType}",
                type = "success",
                createdAt = DateTime.UtcNow
            });

            return donor;
        }
        public async Task<Donor?> UpdateAsync(int id, Donor donor)
        {
            var existing = await _context.Donors.FindAsync(id);
            if (existing == null) return null;

            existing.Name = donor.Name;
            existing.Email = donor.Email;
            existing.BloodType = donor.BloodType;
            existing.Phone = donor.Phone;

            // ✅ تحويل التاريخ لـ UTC
            existing.LastDonationDate = donor.LastDonationDate.HasValue
                ? DateTime.SpecifyKind(donor.LastDonationDate.Value, DateTimeKind.Utc)
                : null;

            if (donor.DonationsCount.HasValue)
            {
                existing.DonationsCount = donor.DonationsCount;
            }

            await _context.SaveChangesAsync();

            await _hubContext.Clients.All.SendAsync("ReceiveNotification", new
            {
                id = 0,
                title = "Donor Updated",
                message = $"Donor {donor.Name}'s information has been updated",
                type = "info",
                createdAt = DateTime.UtcNow
            });

            return existing;
        }
        public async Task<bool> DeleteAsync(int id)
        {
            var donor = await _context.Donors.FindAsync(id);
            if (donor == null) return false;

            var donorName = donor.Name;
            _context.Donors.Remove(donor);
            await _context.SaveChangesAsync();

            // 🔔 Send real-time notification for delete
            try
            {
                await _hubContext.Clients.All.SendAsync("ReceiveNotification", new
                {
                    id = 0,
                    title = "Donor Deleted",
                    message = $"Donor {donorName} has been removed from the system",
                    type = "danger",
                    createdAt = DateTime.UtcNow
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Failed to send delete notification: {ex.Message}");
            }

            return true;
        }
    }
}