using Microsoft.AspNetCore.Mvc;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using BloodBankAPI.DTOs;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RequestController : ControllerBase
    {
        private readonly IRequestService _requestService;

        public RequestController(IRequestService requestService)
        {
            _requestService = requestService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<BloodRequest>>> GetAll()
        {
            var requests = await _requestService.GetAllAsync();
            return Ok(requests);
        }

        [HttpPost]
        public async Task<ActionResult<BloodRequest>> Create([FromBody] CreateRequestDto dto)
        {
            if (string.IsNullOrEmpty(dto.PatientName) || string.IsNullOrEmpty(dto.BloodType))
            {
                return BadRequest(new { message = "Patient name and blood type are required" });
            }

            var request = new BloodRequest
            {
                PatientName = dto.PatientName,
                BloodType = dto.BloodType,
                Quantity = dto.Quantity,
                HospitalName = dto.Hospital,
                Notes = dto.Notes
            };

            var created = await _requestService.CreateAsync(request);
            return Ok(created);
        }

        [HttpPut("{id}/process")]
        public async Task<ActionResult<BloodRequest>> Process(int id)
        {
            var processed = await _requestService.ProcessRequest(id);
            if (processed == null) return NotFound();
            return Ok(processed);
        }
    }
}