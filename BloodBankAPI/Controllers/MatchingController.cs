using BloodBankAPI.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class MatchingController : ControllerBase
    {
        private readonly IMatchingService _matchingService;

        public MatchingController(IMatchingService matchingService)
        {
            _matchingService = matchingService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                              ?? User.FindFirst("id")?.Value;
            return int.TryParse(userIdClaim, out var id) ? id : 0;
        }

        [HttpGet("request/{requestId}")]
        public async Task<IActionResult> GetMatchesByRequest(int requestId)
        {
            var matches = await _matchingService.GetMatchesByRequest(requestId);
            var pendingCount = await _matchingService.GetPendingMatchesCount(requestId);
            var firstResponder = await _matchingService.GetFirstResponder(requestId);

            return Ok(new { matches, pendingCount, firstResponder });
        }

        [HttpGet("my-matches")]
        public async Task<IActionResult> GetMyMatches()
        {
            var donorId = GetCurrentUserId();
            var matches = await _matchingService.GetMatchesByDonor(donorId);
            return Ok(matches);
        }

        [HttpPost("{matchingId}/respond")]
        public async Task<IActionResult> RespondToMatch(int matchingId, [FromBody] DonorResponseDto dto)
        {
            var donorId = GetCurrentUserId();
            var success = await _matchingService.DonorRespond(matchingId, donorId, dto.Response, dto.Message);

            if (!success)
                return BadRequest(new { success = false, message = "Cannot respond to this match. It may be expired or already processed." });

            return Ok(new { success = true });
        }

        [HttpPost("expire-old")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ExpireOldMatches()
        {
            await _matchingService.ExpireOldMatches();
            return Ok(new { success = true });
        }
    }

    public class DonorResponseDto
    {
        public string Response { get; set; } = string.Empty; // Accept or Decline
        public string? Message { get; set; }
    }
}