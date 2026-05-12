using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class QRCodeController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IQRCodeService _qrCodeService;

        public QRCodeController(AppDbContext context, IQRCodeService qrCodeService)
        {
            _context = context;
            _qrCodeService = qrCodeService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                              ?? User.FindFirst("id")?.Value
                              ?? User.FindFirst("Id")?.Value;
            return int.TryParse(userIdClaim, out var id) ? id : 0;
        }

        [HttpPost("generate")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> GenerateQRCode([FromBody] GenerateQRDto dto)
        {
            var bagNumber = await _qrCodeService.GenerateQRCode(dto.DonorId, dto.BloodType);
            var qrImage = await _qrCodeService.GenerateQRCodeImage(bagNumber);

            return File(qrImage, "image/png", $"QR_{bagNumber}.png");
        }

        [HttpGet("bag/{bagNumber}")]
        public async Task<IActionResult> GetBagInfo(string bagNumber)
        {
            var bag = await _context.BloodBags
                .Include(b => b.Donor)
                .FirstOrDefaultAsync(b => b.BagNumber == bagNumber);

            if (bag == null)
                return NotFound(new { success = false, message = "Bag not found" });

            return Ok(new
            {
                success = true,
                id = bag.Id,
                bagNumber = bag.BagNumber,
                bloodType = bag.BloodType,
                donationDate = bag.DonationDate,
                expiryDate = bag.ExpiryDate,
                status = bag.Status,
                donorId = bag.DonorId,
                donorName = bag.Donor?.Name
            });
        }

        [HttpPost("checkin")]
        public async Task<IActionResult> CheckInDonor([FromBody] CheckInDto dto)
        {
            var userId = GetCurrentUserId();
            var user = await _context.Users.FindAsync(userId);

            var bag = await _context.BloodBags.FindAsync(dto.BagId);
            if (bag == null)
                return NotFound(new { success = false, message = "Bag not found" });

            if (bag.Status != "Available")
                return BadRequest(new { success = false, message = $"Bag is already {bag.Status}" });

            // Update bag status
            bag.Status = "Used";
            bag.UsedAt = DateTime.UtcNow;

            // Record check-in
            var checkIn = new DonorCheckIn
            {
                DonorId = dto.DonorId,
                BloodBagId = dto.BagId,
                CheckInTime = DateTime.UtcNow,
                CheckInMethod = "QR",
                CheckedInBy = user?.Name ?? "System"
            };

            _context.DonorCheckIns.Add(checkIn);

            // Update donor's last donation date
            var donor = await _context.Donors.FindAsync(dto.DonorId);
            if (donor != null)
            {
                donor.LastDonationDate = DateTime.UtcNow;
                donor.DonationsCount = (donor.DonationsCount ?? 0) + 1;
            }

            await _context.SaveChangesAsync();

            return Ok(new { success = true, checkIn });
        }

        [HttpGet("available")]
        public async Task<IActionResult> GetAvailableBags(string? bloodType = null)
        {
            var query = _context.BloodBags
                .Include(b => b.Donor)
                .Where(b => b.Status == "Available" && b.ExpiryDate > DateTime.UtcNow);

            if (!string.IsNullOrEmpty(bloodType))
                query = query.Where(b => b.BloodType == bloodType);

            var bags = await query.OrderBy(b => b.ExpiryDate).ToListAsync();
            return Ok(bags);
        }

        [HttpPost("use/{bagId}/{requestId}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> UseBloodBag(int bagId, int requestId)
        {
            var bag = await _context.BloodBags.FindAsync(bagId);
            if (bag == null)
                return NotFound(new { success = false, message = "Bag not found" });

            if (bag.Status != "Available")
                return BadRequest(new { success = false, message = $"Bag is already {bag.Status}" });

            bag.Status = "Used";
            bag.UsedForRequestId = requestId;
            bag.UsedAt = DateTime.UtcNow;

            // Also deduct from inventory
            var inventory = await _context.BloodUnits
                .FirstOrDefaultAsync(i => i.BloodType == bag.BloodType);
            if (inventory != null && inventory.Quantity > 0)
                inventory.Quantity--;

            await _context.SaveChangesAsync();

            return Ok(new { success = true });
        }

        [HttpGet("expiring")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetExpiringBags(int days = 7)
        {
            var threshold = DateTime.UtcNow.AddDays(days);
            var bags = await _context.BloodBags
                .Include(b => b.Donor)
                .Where(b => b.Status == "Available" && b.ExpiryDate <= threshold)
                .OrderBy(b => b.ExpiryDate)
                .ToListAsync();

            return Ok(bags);
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            var total = await _context.BloodBags.CountAsync();
            var available = await _context.BloodBags.CountAsync(b => b.Status == "Available");
            var used = await _context.BloodBags.CountAsync(b => b.Status == "Used");
            var expired = await _context.BloodBags.CountAsync(b => b.Status == "Expired");

            var expiringSoon = await _context.BloodBags
                .CountAsync(b => b.Status == "Available" && b.ExpiryDate <= DateTime.UtcNow.AddDays(7));

            return Ok(new { total, available, used, expired, expiringSoon });
        }
    }

    public class GenerateQRDto
    {
        public int DonorId { get; set; }
        public string BloodType { get; set; } = string.Empty;
    }

    public class CheckInDto
    {
        public int DonorId { get; set; }
        public int BagId { get; set; }
    }
}