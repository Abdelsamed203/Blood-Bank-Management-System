using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IQRCodeService
    {
        Task<string> GenerateQRCode(int donorId, string bloodType);
        Task<BloodBag> RegisterDonation(int donorId, string qrData);
        Task<BloodBag?> GetBloodBagByNumber(string bagNumber);
        Task<List<BloodBag>> GetAvailableBags(string? bloodType = null);
        Task<bool> UseBloodBag(int bagId, int requestId);
        Task<List<BloodBag>> GetExpiringBags(int daysThreshold = 7);
        Task<byte[]> GenerateQRCodeImage(string data);
        Task<DonorCheckIn> RecordCheckIn(int donorId, int bagId, string checkedInBy);
    }
}