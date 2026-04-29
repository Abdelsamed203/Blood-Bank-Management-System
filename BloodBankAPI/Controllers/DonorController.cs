using Microsoft.AspNetCore.Mvc;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DonorController : ControllerBase
    {
        private readonly IDonorService _donorService;

        public DonorController(IDonorService donorService)
        {
            _donorService = donorService;
        }

        // GET: api/Donor?page=1&pageSize=8&bloodType=A+&status=active&search=أحمد
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Donor>>> GetAll(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 8,
            [FromQuery] string? bloodType = null,
            [FromQuery] string? status = null,
            [FromQuery] string? search = null)
        {
            var donors = await _donorService.GetAllAsync(page, pageSize, bloodType, status, search);
            var totalCount = await _donorService.GetTotalCountAsync(bloodType, status, search);

            // إضافة العدد الكلي في الـ Header
            Response.Headers.Append("X-Total-Count", totalCount.ToString());
            Response.Headers.Append("Access-Control-Expose-Headers", "X-Total-Count");

            return Ok(donors);
        }

        // GET: api/Donor/stats
        [HttpGet("stats")]
        public async Task<ActionResult<object>> GetStats()
        {
            var stats = await _donorService.GetStatsAsync();
            return Ok(stats);
        }

        // GET: api/Donor/5
        [HttpGet("{id}")]
        public async Task<ActionResult<Donor>> GetById(int id)
        {
            var donor = await _donorService.GetByIdAsync(id);
            if (donor == null) return NotFound();
            return Ok(donor);
        }

        // POST: api/Donor
        [HttpPost]
        public async Task<ActionResult<Donor>> Create(Donor donor)
        {
            var created = await _donorService.AddAsync(donor);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        // PUT: api/Donor/5
        [HttpPut("{id}")]
        public async Task<ActionResult<Donor>> Update(int id, Donor donor)
        {
            var updated = await _donorService.UpdateAsync(id, donor);
            if (updated == null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/Donor/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _donorService.DeleteAsync(id);
            if (!result) return NotFound();
            return NoContent();
        }
    }
}