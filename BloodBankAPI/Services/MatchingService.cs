using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class MatchingService : IMatchingService
    {
        private readonly AppDbContext _context;
        private readonly INotificationService _notificationService;

        public MatchingService(AppDbContext context, INotificationService notificationService)
        {
            _context = context;
            _notificationService = notificationService;
        }

        public async Task<List<Donor>> FindMatchingDonors(string bloodType, int requestId)
        {
            // Find donors with matching blood type, active status, and eligible to donate (last donation > 3 months)
            var threeMonthsAgo = DateTime.UtcNow.AddMonths(-3);

            var donors = await _context.Donors
                .Where(d => d.BloodType == bloodType
                         && d.Status == true
                         && (d.LastDonationDate == null || d.LastDonationDate <= threeMonthsAgo))
                .OrderByDescending(d => d.DonationsCount)
                .Take(10)
                .ToListAsync();

            // Create matching records
            foreach (var donor in donors)
            {
                var existingMatch = await _context.MatchingRequests
                    .FirstOrDefaultAsync(m => m.BloodRequestId == requestId && m.DonorId == donor.Id);

                if (existingMatch == null)
                {
                    var match = new MatchingRequest
                    {
                        BloodRequestId = requestId,
                        DonorId = donor.Id,
                        Status = "Pending",
                        CreatedAt = DateTime.UtcNow,
                        ExpiresAt = DateTime.UtcNow.AddMinutes(30) // 30 minutes to respond
                    };
                    _context.MatchingRequests.Add(match);
                }
            }

            await _context.SaveChangesAsync();
            return donors;
        }

        public async Task SendMatchNotifications(int requestId, List<Donor> donors)
        {
            var request = await _context.BloodRequests.FindAsync(requestId);
            if (request == null) return;

            foreach (var donor in donors)
            {
                await _notificationService.SendToUser(
                    userId: donor.Id,
                    title: "🎯 Blood Request Matching Your Type",
                    message: $"A patient needs {request.BloodType} blood at {request.HospitalName}. Click to respond within 30 minutes.",
                    type: "matching_request",
                    relatedId: requestId,
                    link: $"/donor-response.html?requestId={requestId}&donorId={donor.Id}"
                );
            }
        }

        public async Task<MatchingRequest?> GetMatchingRequest(int id)
        {
            return await _context.MatchingRequests
                .Include(m => m.BloodRequest)
                .Include(m => m.Donor)
                .FirstOrDefaultAsync(m => m.Id == id);
        }

        public async Task<List<MatchingRequest>> GetMatchesByRequest(int requestId)
        {
            return await _context.MatchingRequests
                .Include(m => m.Donor)
                .Where(m => m.BloodRequestId == requestId)
                .OrderByDescending(m => m.CreatedAt)
                .ToListAsync();
        }

        public async Task<List<MatchingRequest>> GetMatchesByDonor(int donorId)
        {
            return await _context.MatchingRequests
                .Include(m => m.BloodRequest)
                .Where(m => m.DonorId == donorId)
                .OrderByDescending(m => m.CreatedAt)
                .ToListAsync();
        }

        public async Task<bool> DonorRespond(int matchingId, int donorId, string response, string? message = null)
        {
            var match = await _context.MatchingRequests
                .FirstOrDefaultAsync(m => m.Id == matchingId && m.DonorId == donorId);

            if (match == null || match.Status != "Pending")
                return false;

            if (match.ExpiresAt < DateTime.UtcNow)
            {
                match.Status = "Expired";
                await _context.SaveChangesAsync();
                return false;
            }

            match.Status = response == "Accept" ? "Accepted" : "Declined";
            match.RespondedAt = DateTime.UtcNow;

            var donorResponse = new DonorResponse
            {
                MatchingRequestId = matchingId,
                DonorId = donorId,
                Response = response,
                Message = message,
                RespondedAt = DateTime.UtcNow
            };
            _context.DonorResponses.Add(donorResponse);

            await _context.SaveChangesAsync();

            // If donor accepted, notify admins and doctors
            if (response == "Accept")
            {
                var request = await _context.BloodRequests.FindAsync(match.BloodRequestId);
                var donor = await _context.Donors.FindAsync(donorId);

                await _notificationService.SendToRole(
                    role: "Admin",
                    title: "Donor Accepted Match",
                    message: $"Donor {donor?.Name} has accepted to donate blood for request #{match.BloodRequestId}",
                    type: "donor_accepted",
                    relatedId: match.BloodRequestId,
                    link: $"/requests.html?id={match.BloodRequestId}"
                );
            }

            return true;
        }

        public async Task<MatchingRequest?> GetFirstResponder(int requestId)
        {
            return await _context.MatchingRequests
                .Include(m => m.Donor)
                .FirstOrDefaultAsync(m => m.BloodRequestId == requestId && m.Status == "Accepted");
        }

        public async Task ExpireOldMatches()
        {
            var expiredMatches = await _context.MatchingRequests
                .Where(m => m.Status == "Pending" && m.ExpiresAt < DateTime.UtcNow)
                .ToListAsync();

            foreach (var match in expiredMatches)
            {
                match.Status = "Expired";
            }

            await _context.SaveChangesAsync();
        }

        public async Task<int> GetPendingMatchesCount(int requestId)
        {
            return await _context.MatchingRequests
                .CountAsync(m => m.BloodRequestId == requestId && m.Status == "Pending");
        }
    }
}