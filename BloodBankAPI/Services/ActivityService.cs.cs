using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class ActivityService : IActivityService
    {
        private readonly AppDbContext _context;

        public ActivityService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<ActivityLog> LogActivityAsync(int userId, string userName, string action, string? itemType, string? itemName, string? details, string? ipAddress)
        {
            var activity = new ActivityLog
            {
                UserId = userId,
                UserName = userName,
                Action = action,
                ItemType = itemType,
                ItemName = itemName,
                Details = details,
                IpAddress = ipAddress,
                Timestamp = DateTime.Now
            };

            _context.ActivityLogs.Add(activity);
            await _context.SaveChangesAsync();
            return activity;
        }

        public async Task<List<ActivityLog>> GetAllActivitiesAsync(int page, int pageSize, string? action, string? userName, DateTime? fromDate, DateTime? toDate)
        {
            var query = _context.ActivityLogs.AsQueryable();

            if (!string.IsNullOrEmpty(action))
                query = query.Where(x => x.Action == action);

            if (!string.IsNullOrEmpty(userName))
                query = query.Where(x => x.UserName.Contains(userName));

            if (fromDate.HasValue)
                query = query.Where(x => x.Timestamp >= fromDate.Value);

            if (toDate.HasValue)
                query = query.Where(x => x.Timestamp <= toDate.Value);

            return await query
                .OrderByDescending(x => x.Timestamp)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> GetTotalCountAsync(string? action, string? userName, DateTime? fromDate, DateTime? toDate)
        {
            var query = _context.ActivityLogs.AsQueryable();

            if (!string.IsNullOrEmpty(action))
                query = query.Where(x => x.Action == action);

            if (!string.IsNullOrEmpty(userName))
                query = query.Where(x => x.UserName.Contains(userName));

            if (fromDate.HasValue)
                query = query.Where(x => x.Timestamp >= fromDate.Value);

            if (toDate.HasValue)
                query = query.Where(x => x.Timestamp <= toDate.Value);

            return await query.CountAsync();
        }

        public async Task<object> GetStatsAsync()
        {
            var total = await _context.ActivityLogs.CountAsync();
            var today = DateTime.Today;
            var todayCount = await _context.ActivityLogs.CountAsync(x => x.Timestamp >= today);
            var uniqueUsers = await _context.ActivityLogs.Select(x => x.UserId).Distinct().CountAsync();

            return new { total, todayCount, uniqueUsers };
        }

        public async Task<bool> DeleteAllAsync()
        {
            var all = await _context.ActivityLogs.ToListAsync();
            _context.ActivityLogs.RemoveRange(all);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> DeleteOldActivitiesAsync(int days)
        {
            var cutoff = DateTime.Now.AddDays(-days);
            var oldActivities = await _context.ActivityLogs.Where(x => x.Timestamp < cutoff).ToListAsync();
            _context.ActivityLogs.RemoveRange(oldActivities);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}