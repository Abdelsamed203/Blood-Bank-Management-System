using BloodBankAPI.Data;
using BloodBankAPI.DTOs;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using BCrypt.Net;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class AuthService : IAuthService
    {
        private readonly AppDbContext _context;
        private readonly JwtHelper _jwt;

        public AuthService(AppDbContext context, JwtHelper jwt)
        {
            _context = context;
            _jwt = jwt;
        }

        // Services/AuthService.cs - تعديل RegisterAsync
        public async Task<string> RegisterAsync(RegisterDto dto)
        {
            var existingUser = await _context.Users
                .FirstOrDefaultAsync(x => x.Email == dto.Email);

            if (existingUser != null)
            {
                return "User already exists with this email";
            }

            // التحقق من الصلاحية المدخلة
            var validRoles = new[] { "Admin", "Doctor", "Staff" };
            var role = validRoles.Contains(dto.Role) ? dto.Role : "Staff";

            var user = new User
            {
                Name = dto.Name,
                Email = dto.Email,
                Password = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                Role = role,
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return "User registered successfully";
        }
        // Services/AuthService.cs - تعديل LoginAsync
        public async Task<object> LoginAsync(LoginDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(x => x.Email == dto.Email);

            if (user == null)
            {
                return "Invalid email or password";
            }

            if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.Password))
            {
                return "Invalid email or password";
            }

            // Update last login
            user.LastLoginAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var token = _jwt.GenerateToken(user);

            return new
            {
                success = true,
                token = token,
                id = user.Id,
                name = user.Name,
                email = user.Email,
                role = user.Role ?? "Staff",        // ← أضف هذا
                createdAt = user.CreatedAt,
                lastLoginAt = user.LastLoginAt,
                avatar = user.Avatar
            };
        }
    }
}