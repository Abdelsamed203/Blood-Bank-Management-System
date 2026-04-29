using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class HospitalService : IHospitalService
    {
        private readonly AppDbContext _context;

        public HospitalService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<HospitalStats> GetStatsAsync()
        {
            var stats = await _context.HospitalStats.FirstOrDefaultAsync();

            if (stats == null)
            {
                stats = new HospitalStats
                {
                    LastUpdated = DateTime.UtcNow // ✅ حل المشكلة هنا
                };

                _context.HospitalStats.Add(stats);
                await _context.SaveChangesAsync();
            }

            return stats;
        }

        public async Task<HospitalStats> UpdateStatsAsync(HospitalStats stats)
        {
            var existing = await GetStatsAsync();

            existing.TotalBeds = stats.TotalBeds;
            existing.AvailableBeds = stats.AvailableBeds;
            existing.AdmittedToday = stats.AdmittedToday;
            existing.DischargedToday = stats.DischargedToday;
            existing.OccupancyRate = stats.OccupancyRate;
            existing.LastUpdated = DateTime.UtcNow; // ✅

            await _context.SaveChangesAsync();
            return existing;
        }

        public async Task<HospitalStats> UpdateAdmittedToday(int count)
        {
            var stats = await GetStatsAsync();

            stats.AdmittedToday = count;
            stats.OccupancyRate = ((stats.TotalBeds - stats.AvailableBeds) / (double)stats.TotalBeds) * 100;
            stats.LastUpdated = DateTime.UtcNow; // ✅

            await _context.SaveChangesAsync();
            return stats;
        }

        public async Task<HospitalStats> UpdateDischargedToday(int count)
        {
            var stats = await GetStatsAsync();

            stats.DischargedToday = count;
            stats.AvailableBeds = Math.Min(stats.TotalBeds, stats.AvailableBeds + count);
            stats.OccupancyRate = ((stats.TotalBeds - stats.AvailableBeds) / (double)stats.TotalBeds) * 100;
            stats.LastUpdated = DateTime.UtcNow; // ✅

            await _context.SaveChangesAsync();
            return stats;
        }

        public async Task<HospitalStats> UpdateAvailableBeds(int count)
        {
            var stats = await GetStatsAsync();

            stats.AvailableBeds = Math.Max(0, Math.Min(stats.TotalBeds, count));
            stats.OccupancyRate = ((stats.TotalBeds - stats.AvailableBeds) / (double)stats.TotalBeds) * 100;
            stats.LastUpdated = DateTime.UtcNow; // ✅

            await _context.SaveChangesAsync();
            return stats;
        }
    }
}