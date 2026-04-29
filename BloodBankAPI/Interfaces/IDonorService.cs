using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IDonorService
    {
        Task<List<Donor>> GetAllAsync(int page, int pageSize, string? bloodType, string? status, string? search);
        Task<int> GetTotalCountAsync(string? bloodType, string? status, string? search);
        Task<object> GetStatsAsync();
        Task<Donor?> GetByIdAsync(int id);
        Task<Donor> AddAsync(Donor donor);
        Task<Donor?> UpdateAsync(int id, Donor donor);
        Task<bool> DeleteAsync(int id);
    }
}