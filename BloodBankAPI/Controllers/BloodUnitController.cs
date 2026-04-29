using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.AspNetCore.Mvc;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BloodUnitController : ControllerBase
    {
        private readonly IBloodUnitService _bloodUnitService;

        public BloodUnitController(IBloodUnitService bloodUnitService)
        {
            _bloodUnitService = bloodUnitService;
        }

        // GET: api/BloodUnit
        [HttpGet]
        public async Task<ActionResult<IEnumerable<BloodUnit>>> GetAll()
        {
            var bloodUnits = await _bloodUnitService.GetAllAsync();
            return Ok(bloodUnits);
        }

        // GET: api/BloodUnit/5
        [HttpGet("{id}")]
        public async Task<ActionResult<BloodUnit>> GetById(int id)
        {
            var bloodUnit = await _bloodUnitService.GetByIdAsync(id);
            if (bloodUnit == null) return NotFound();
            return Ok(bloodUnit);
        }

        // GET: api/BloodUnit/type/A+
        [HttpGet("type/{bloodType}")]
        public async Task<ActionResult<BloodUnit>> GetByBloodType(string bloodType)
        {
            var bloodUnit = await _bloodUnitService.GetByBloodTypeAsync(bloodType);
            if (bloodUnit == null) return NotFound();
            return Ok(bloodUnit);
        }

        // GET: api/BloodUnit/total
        [HttpGet("total")]
        public async Task<ActionResult<object>> GetTotal()
        {
            var total = await _bloodUnitService.GetTotalUnitsAsync();
            return Ok(new { total });
        }

        // POST: api/BloodUnit
        [HttpPost]
        public async Task<ActionResult<BloodUnit>> Create(BloodUnit bloodUnit)
        {
            var created = await _bloodUnitService.AddAsync(bloodUnit);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        // PUT: api/BloodUnit/5/quantity/10
        [HttpPut("{id}/quantity/{quantity}")]
        public async Task<ActionResult<BloodUnit>> UpdateQuantity(int id, int quantity)
        {
            var updated = await _bloodUnitService.UpdateQuantityAsync(id, quantity);
            if (updated == null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/BloodUnit/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _bloodUnitService.DeleteAsync(id);
            if (!result) return NotFound();
            return NoContent();
        }
    }
}