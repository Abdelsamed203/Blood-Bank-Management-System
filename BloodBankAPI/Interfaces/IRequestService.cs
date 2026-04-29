using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IRequestService
    {
        Task<List<BloodRequest>> GetAllAsync();
        Task<BloodRequest> CreateAsync(BloodRequest request);
        Task<BloodRequest?> ApproveRequest(int id);  // جديدة
        Task<BloodRequest?> RejectRequest(int id, string reason = "Insufficient stock");  // جديدة
        Task<BloodRequest?> ProcessRequest(int id);  // قديمة للتوافق
    }
}