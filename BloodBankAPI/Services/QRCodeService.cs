using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;
using QRCoder;
using System.Drawing;
using System.Drawing.Imaging;

namespace BloodBankAPI.Services
{
    public class QRCodeService : IQRCodeService
    {
        private readonly AppDbContext _context;
        private readonly INotificationService _notificationService;

        public QRCodeService(AppDbContext context, INotificationService notificationService)
        {
            _context = context;
            _notificationService = notificationService;
        }

        public async Task<string> GenerateQRCode(int donorId, string bloodType)
        {
            var donor = await _context.Donors.FindAsync(donorId);
            if (donor == null) throw new Exception("Donor not found");

            var bagNumber = $"BBMS-{DateTime.UtcNow:yyyyMMdd}-{donorId}-{Guid.NewGuid().ToString().Substring(0, 8)}";
            var expiryDate = DateTime.UtcNow.AddDays(35);

            var bloodBag = new BloodBag
            {
                DonorId = donorId,
                BagNumber = bagNumber,
                BloodType = bloodType,
                DonationDate = DateTime.UtcNow,
                ExpiryDate = expiryDate,
                Status = "Available",
                Quantity = 1
            };

            _context.BloodBags.Add(bloodBag);
            await _context.SaveChangesAsync();

            return bagNumber;
        }

        public async Task<BloodBag> RegisterDonation(int donorId, string qrData)
        {
            var bloodBag = await _context.BloodBags
                .FirstOrDefaultAsync(b => b.BagNumber == qrData && b.DonorId == donorId);

            if (bloodBag == null)
                throw new Exception("Invalid QR Code or donor mismatch");

            if (bloodBag.Status != "Available")
                throw new Exception($"Blood bag is already {bloodBag.Status}");

            return bloodBag;
        }

        public async Task<BloodBag?> GetBloodBagByNumber(string bagNumber)
        {
            return await _context.BloodBags
                .Include(b => b.Donor)
                .FirstOrDefaultAsync(b => b.BagNumber == bagNumber);
        }

        public async Task<List<BloodBag>> GetAvailableBags(string? bloodType = null)
        {
            var query = _context.BloodBags
                .Where(b => b.Status == "Available" && b.ExpiryDate > DateTime.UtcNow);

            if (!string.IsNullOrEmpty(bloodType))
                query = query.Where(b => b.BloodType == bloodType);

            return await query
                .Include(b => b.Donor)
                .OrderBy(b => b.ExpiryDate)
                .ToListAsync();
        }

        public async Task<bool> UseBloodBag(int bagId, int requestId)
        {
            var bag = await _context.BloodBags.FindAsync(bagId);
            if (bag == null || bag.Status != "Available")
                return false;

            bag.Status = "Used";
            bag.UsedForRequestId = requestId;
            bag.UsedAt = DateTime.UtcNow;

            var inventory = await _context.BloodUnits
                .FirstOrDefaultAsync(i => i.BloodType == bag.BloodType);
            if (inventory != null && inventory.Quantity > 0)
                inventory.Quantity--;

            await _context.SaveChangesAsync();

            await _notificationService.SendToRole(
                role: "Admin",
                title: "Blood Bag Used",
                message: $"Blood bag #{bag.BagNumber} ({bag.BloodType}) was used for request #{requestId}",
                type: "info",
                relatedId: requestId,
                link: $"/requests.html?id={requestId}"
            );

            return true;
        }

        public async Task<List<BloodBag>> GetExpiringBags(int daysThreshold = 7)
        {
            var threshold = DateTime.UtcNow.AddDays(daysThreshold);
            return await _context.BloodBags
                .Where(b => b.Status == "Available" && b.ExpiryDate <= threshold)
                .Include(b => b.Donor)
                .OrderBy(b => b.ExpiryDate)
                .ToListAsync();
        }

        public async Task<byte[]> GenerateQRCodeImage(string data)
        {
            using (var qrGenerator = new QRCodeGenerator())
            using (var qrCodeData = qrGenerator.CreateQrCode(data, QRCodeGenerator.ECCLevel.Q))
            using (var qrCode = new PngByteQRCode(qrCodeData))
            {
                return qrCode.GetGraphic(20);
            }
        }

        public async Task<DonorCheckIn> RecordCheckIn(int donorId, int bagId, string checkedInBy)
        {
            var checkIn = new DonorCheckIn
            {
                DonorId = donorId,
                BloodBagId = bagId,
                CheckInTime = DateTime.UtcNow,
                CheckInMethod = "QR",
                CheckedInBy = checkedInBy
            };

            _context.DonorCheckIns.Add(checkIn);

            var donor = await _context.Donors.FindAsync(donorId);
            if (donor != null)
            {
                donor.LastDonationDate = DateTime.UtcNow;
                donor.DonationsCount = (donor.DonationsCount ?? 0) + 1;
            }

            var bag = await _context.BloodBags.FindAsync(bagId);
            if (bag != null)
            {
                bag.Status = "Used";
                bag.UsedAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();

            return checkIn;
        }
    }
}