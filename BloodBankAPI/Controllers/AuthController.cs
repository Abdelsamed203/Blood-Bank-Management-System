using BloodBankAPI.Data;
using BloodBankAPI.DTOs;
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
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly AppDbContext _context;

        public AuthController(IAuthService authService, AppDbContext context)
        {
            _authService = authService;
            _context = context;
        }

        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                              ?? User.FindFirst("id")?.Value
                              ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
                return null;

            return userId;
        }

        // ========================================
        // REGISTER - مع إضافة الصلاحية
        // ========================================
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { message = "Invalid data", errors = ModelState });

            var result = await _authService.RegisterAsync(dto);

            if (result.Contains("already exists"))
                return BadRequest(new { message = result });

            return Ok(new { message = result });
        }

        // ========================================
        // LOGIN - مع إرجاع الصلاحية
        // ========================================
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { message = "Invalid data", errors = ModelState });

            var result = await _authService.LoginAsync(dto);

            if (result is string errorMessage)
                return Unauthorized(new { message = errorMessage });

            // result هو object يحتوي على token, user data
            return Ok(result);
        }

        // ========================================
        // GET CURRENT USER - مع الصلاحية
        // ========================================
        [Authorize]
        [HttpGet("current")]
        public async Task<ActionResult<object>> GetCurrentUser()
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized(new { message = "User ID not found in token" });

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null)
                return NotFound(new { message = "User not found" });

            return Ok(new
            {
                id = user.Id,
                name = user.Name ?? string.Empty,
                email = user.Email ?? string.Empty,
                role = user.Role ?? "Staff",
                createdAt = user.CreatedAt,
                lastLoginAt = user.LastLoginAt,
                avatar = user.Avatar
            });
        }

        // ========================================
        // GET USER BY ID - مع الصلاحية
        // ========================================
        [Authorize(Roles = "Admin")]
        [HttpGet("{id}")]
        public async Task<ActionResult<object>> GetUserById(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound(new { message = "User not found" });

            return Ok(new
            {
                id = user.Id,
                name = user.Name ?? string.Empty,
                email = user.Email ?? string.Empty,
                role = user.Role ?? "Staff",
                createdAt = user.CreatedAt,
                lastLoginAt = user.LastLoginAt,
                avatar = user.Avatar
            });
        }

        // ========================================
        // GET ALL USERS - فقط Admin
        // ========================================
        [Authorize(Roles = "Admin")]
        [HttpGet("all")]
        public async Task<ActionResult<object>> GetAllUsers()
        {
            var users = await _context.Users
                .Select(u => new
                {
                    u.Id,
                    u.Name,
                    u.Email,
                    u.Role,
                    u.CreatedAt,
                    u.LastLoginAt,
                    u.Avatar
                })
                .ToListAsync();

            return Ok(users);
        }

        // ========================================
        // UPDATE USER ROLE - فقط Admin
        // ========================================
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}/role")]
        public async Task<IActionResult> UpdateUserRole(int id, [FromBody] UpdateRoleDto dto)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound(new { message = "User not found" });

            var validRoles = new[] { "Admin", "Doctor", "Staff" };
            if (!validRoles.Contains(dto.Role))
                return BadRequest(new { message = "Invalid role. Allowed: Admin, Doctor, Staff" });

            user.Role = dto.Role;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Role updated successfully", role = user.Role });
        }

        // ========================================
        // CHANGE PASSWORD
        // ========================================
        [Authorize]
        [HttpPost("change-password")]
        public async Task<ActionResult<object>> ChangePassword([FromBody] ChangePasswordDto dto)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized();

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null)
                return NotFound();

            if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.Password))
                return BadRequest(new { message = "Current password is incorrect" });

            user.Password = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Password changed successfully" });
        }

        // ========================================
        // UPDATE PROFILE
        // ========================================
        [Authorize]
        [HttpPut("profile")]
        public async Task<ActionResult<object>> UpdateProfile([FromBody] UpdateProfileDto dto)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized();

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null)
                return NotFound();

            if (!string.IsNullOrEmpty(dto?.Name))
                user.Name = dto.Name;

            if (!string.IsNullOrEmpty(dto?.Email))
                user.Email = dto.Email;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = user.Id,
                name = user.Name,
                email = user.Email,
                role = user.Role,
                createdAt = user.CreatedAt,
                lastLoginAt = user.LastLoginAt,
                avatar = user.Avatar,
                message = "Profile updated successfully"
            });
        }

        // ========================================
        // AVATAR ENDPOINTS
        // ========================================
        [Authorize]
        [HttpPost("upload-avatar")]
        public async Task<IActionResult> UploadAvatar([FromBody] AvatarDto dto)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized(new { message = "User not authenticated" });

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null)
                return NotFound(new { message = "User not found" });

            user.Avatar = dto?.AvatarBase64;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = string.IsNullOrEmpty(dto?.AvatarBase64) ? "Avatar removed successfully" : "Avatar uploaded successfully",
                avatarUrl = user.Avatar
            });
        }

        [Authorize]
        [HttpGet("get-avatar")]
        public async Task<IActionResult> GetAvatar()
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized(new { message = "User not authenticated" });

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null)
                return NotFound(new { message = "User not found" });

            return Ok(new { avatarUrl = user.Avatar });
        }
    }
}