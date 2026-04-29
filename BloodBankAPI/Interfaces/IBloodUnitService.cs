using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IBloodUnitService
    {
        Task<List<BloodUnit>> GetAllAsync();
        Task<BloodUnit?> GetByIdAsync(int id);
        Task<BloodUnit?> GetByBloodTypeAsync(string bloodType);
        Task<BloodUnit> AddAsync(BloodUnit bloodUnit);
        Task<BloodUnit?> UpdateQuantityAsync(int id, int quantity);
        Task<bool> DeleteAsync(int id);
        Task<int> GetTotalUnitsAsync();
    }
}