using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IActivityService
    {
        Task<ActivityLog> LogActivityAsync(int userId, string userName, string action, string? itemType, string? itemName, string? details, string? ipAddress);
        Task<List<ActivityLog>> GetAllActivitiesAsync(int page, int pageSize, string? action, string? userName, DateTime? fromDate, DateTime? toDate);
        Task<int> GetTotalCountAsync(string? action, string? userName, DateTime? fromDate, DateTime? toDate);
        Task<object> GetStatsAsync();
        Task<bool> DeleteAllAsync();
        Task<bool> DeleteOldActivitiesAsync(int days);
    }
}