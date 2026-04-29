using BloodBankAPI.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Controllers
{

    namespace BloodBankAPI.Controllers
    {
        [Route("api/[controller]")]
        [ApiController]
        public class DashboardController : ControllerBase
        {
            private readonly AppDbContext _context;

            public DashboardController(AppDbContext context)
            {
                _context = context;
            }

            [HttpGet]
            public async Task<IActionResult> GetDashboard()
            {
                var totalDonors = await _context.Donors.CountAsync();

                var totalBloodUnits = await _context.BloodRequests.SumAsync(x => x.Quantity);

                var pendingRequests = await _context.BloodRequests
                    .CountAsync(x => x.Status == "Pending");

                var approvedRequests = await _context.BloodRequests
                    .CountAsync(x => x.Status == "Approved");

                return Ok(new
                {
                    totalDonors,
                    totalBloodUnits,
                    pendingRequests,
                    approvedRequests
                });
            }
        }
    }
}
