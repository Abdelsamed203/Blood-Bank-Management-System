using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    //[Authorize]
    public class HospitalController : ControllerBase
    {
        private readonly IHospitalService _hospitalService;

        public HospitalController(IHospitalService hospitalService)
        {
            _hospitalService = hospitalService;
        }

        [HttpGet("stats")]
        public async Task<ActionResult<HospitalStats>> GetStats()
        {
            var stats = await _hospitalService.GetStatsAsync();
            return Ok(stats);
        }

        [HttpPut("stats")]
        public async Task<ActionResult<HospitalStats>> UpdateStats([FromBody] HospitalStats stats)
        {
            var updated = await _hospitalService.UpdateStatsAsync(stats);
            return Ok(updated);
        }

        [HttpPut("admitted/{count}")]
        public async Task<ActionResult<HospitalStats>> UpdateAdmitted(int count)
        {
            var updated = await _hospitalService.UpdateAdmittedToday(count);
            return Ok(updated);
        }

        [HttpPut("discharged/{count}")]
        public async Task<ActionResult<HospitalStats>> UpdateDischarged(int count)
        {
            var updated = await _hospitalService.UpdateDischargedToday(count);
            return Ok(updated);
        }

        [HttpPut("beds/{count}")]
        public async Task<ActionResult<HospitalStats>> UpdateBeds(int count)
        {
            var updated = await _hospitalService.UpdateAvailableBeds(count);
            return Ok(updated);
        }
    }
}