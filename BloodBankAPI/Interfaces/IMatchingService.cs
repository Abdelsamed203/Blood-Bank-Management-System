using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IMatchingService
    {
        Task<List<Donor>> FindMatchingDonors(string bloodType, int requestId);
        Task SendMatchNotifications(int requestId, List<Donor> donors);
        Task<MatchingRequest?> GetMatchingRequest(int id);
        Task<List<MatchingRequest>> GetMatchesByRequest(int requestId);
        Task<List<MatchingRequest>> GetMatchesByDonor(int donorId);
        Task<bool> DonorRespond(int matchingId, int donorId, string response, string? message = null);
        Task<MatchingRequest?> GetFirstResponder(int requestId);
        Task ExpireOldMatches();
        Task<int> GetPendingMatchesCount(int requestId);
    }
}