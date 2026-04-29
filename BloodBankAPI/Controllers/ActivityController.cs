using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ActivityController : ControllerBase
    {
        private readonly IActivityService _activityService;

        public ActivityController(IActivityService activityService)
        {
            _activityService = activityService;
        }

        [HttpGet]
        public async Task<ActionResult<object>> GetAll(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? action = null,
            [FromQuery] string? userName = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var activities = await _activityService.GetAllActivitiesAsync(page, pageSize, action, userName, fromDate, toDate);
            var totalCount = await _activityService.GetTotalCountAsync(action, userName, fromDate, toDate);

            Response.Headers.Add("X-Total-Count", totalCount.ToString());
            return Ok(activities);
        }

        [HttpGet("stats")]
        public async Task<ActionResult<object>> GetStats()
        {
            var stats = await _activityService.GetStatsAsync();
            return Ok(stats);
        }

        [HttpPost]
        public async Task<ActionResult<ActivityLog>> LogActivity([FromBody] CreateActivityDto dto)
        {
            var activity = await _activityService.LogActivityAsync(
                dto.UserId, dto.UserName, dto.Action, dto.ItemType, dto.ItemName, dto.Details, dto.IpAddress
            );
            return Ok(activity);
        }

        [HttpDelete("all")]
        public async Task<IActionResult> DeleteAll()
        {
            await _activityService.DeleteAllAsync();
            return Ok(new { message = "All activities deleted" });
        }

        [HttpDelete("old/{days}")]
        public async Task<IActionResult> DeleteOld(int days)
        {
            await _activityService.DeleteOldActivitiesAsync(days);
            return Ok(new { message = $"Activities older than {days} days deleted" });
        }
    }

    public class CreateActivityDto
    {
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public string? ItemType { get; set; }
        public string? ItemName { get; set; }
        public string? Details { get; set; }
        public string? IpAddress { get; set; }
    }
}