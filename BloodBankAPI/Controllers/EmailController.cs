using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmailController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IEmailService _emailService;

        public EmailController(AppDbContext context, IEmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }

        [HttpGet("logs")]
        public async Task<IActionResult> GetLogs(int page = 1, int pageSize = 20, string? search = null, string? status = null, string? type = null)
        {
            var query = _context.EmailLogs.AsQueryable();

            if (!string.IsNullOrEmpty(search))
                query = query.Where(l => l.RecipientEmail.Contains(search) || l.Subject.Contains(search));
            if (!string.IsNullOrEmpty(status))
                query = query.Where(l => l.Status == status);
            if (!string.IsNullOrEmpty(type))
                query = query.Where(l => l.EmailType == type);

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(l => l.SentAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return Ok(new { items, totalCount, totalPages = (int)Math.Ceiling(totalCount / (double)pageSize) });
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            var total = await _context.EmailLogs.CountAsync();
            var sent = await _context.EmailLogs.CountAsync(l => l.Status == "Sent");
            var failed = await _context.EmailLogs.CountAsync(l => l.Status == "Failed");
            var successRate = total > 0 ? Math.Round((double)sent / total * 100, 1) : 0;

            return Ok(new { total, sent, failed, successRate = $"{successRate}%" });
        }

        [HttpGet("settings")]
        public async Task<IActionResult> GetSettings()
        {
            // جلب الإعدادات من قاعدة البيانات
            var settings = await _context.EmailSettings.ToListAsync();

            // لو مفيش إعدادات، أرجع قيم افتراضية فارغة
            var smtpHost = settings.FirstOrDefault(s => s.SettingKey == "SMTP_Host")?.SettingValue ?? "";
            var smtpPort = settings.FirstOrDefault(s => s.SettingKey == "SMTP_Port")?.SettingValue ?? "587";
            var smtpUser = settings.FirstOrDefault(s => s.SettingKey == "SMTP_User")?.SettingValue ?? "";
            var smtpPassword = settings.FirstOrDefault(s => s.SettingKey == "SMTP_Password")?.SettingValue ?? "";
            var fromEmail = settings.FirstOrDefault(s => s.SettingKey == "From_Email")?.SettingValue ?? "";
            var fromName = settings.FirstOrDefault(s => s.SettingKey == "From_Name")?.SettingValue ?? "";
            var lowStockThreshold = settings.FirstOrDefault(s => s.SettingKey == "LowStock_Threshold")?.SettingValue ?? "10";

            return Ok(new { smtpHost, smtpPort, smtpUser, smtpPassword, fromEmail, fromName, lowStockThreshold });
        }

        [HttpPost("settings")]
        public async Task<IActionResult> UpdateSettings([FromBody] EmailSettingsDto dto)
        {
            // حفظ الإعدادات (تحديث إذا موجود، إضافة إذا مش موجود)
            await UpdateOrCreateSetting("SMTP_Host", dto.SmtpHost);
            await UpdateOrCreateSetting("SMTP_Port", dto.SmtpPort.ToString());
            await UpdateOrCreateSetting("SMTP_User", dto.SmtpUser);
            await UpdateOrCreateSetting("SMTP_Password", dto.SmtpPassword);
            await UpdateOrCreateSetting("From_Email", dto.FromEmail);
            await UpdateOrCreateSetting("From_Name", dto.FromName);
            await UpdateOrCreateSetting("LowStock_Threshold", dto.LowStockThreshold.ToString());

            return Ok(new { success = true });
        }

        private async Task UpdateOrCreateSetting(string key, string value)
        {
            var setting = await _context.EmailSettings.FirstOrDefaultAsync(s => s.SettingKey == key);
            if (setting != null)
            {
                setting.SettingValue = value;
            }
            else
            {
                _context.EmailSettings.Add(new EmailSetting { SettingKey = key, SettingValue = value });
            }
            await _context.SaveChangesAsync();
        }

        [HttpPost("test")]
        public async Task<IActionResult> SendTestEmail([FromBody] TestEmailDto dto)
        {
            if (string.IsNullOrEmpty(dto?.Email))
            {
                return BadRequest(new { success = false, message = "Email is required" });
            }

            var success = await _emailService.SendWelcomeEmail(dto.Email, "Test User", 0);

            if (success)
                return Ok(new { success = true, message = "Email sent" });
            else
                return BadRequest(new { success = false, message = "Failed to send email. Check SMTP settings." });
        }

        [HttpPost("resend/{id}")]
        public async Task<IActionResult> ResendEmail(int id)
        {
            var log = await _context.EmailLogs.FindAsync(id);
            if (log == null)
                return NotFound();

            bool success = false;
            switch (log.EmailType)
            {
                case "Welcome":
                    success = await _emailService.SendWelcomeEmail(log.RecipientEmail, log.RecipientName ?? "User", log.ReferenceId ?? 0);
                    break;
                default:
                    return BadRequest(new { message = "Cannot resend this email type" });
            }

            return Ok(new { success });
        }
    }

    public class EmailSettingsDto
    {
        public string SmtpHost { get; set; } = string.Empty;
        public int SmtpPort { get; set; } = 587;
        public string SmtpUser { get; set; } = string.Empty;
        public string SmtpPassword { get; set; } = string.Empty;
        public string FromEmail { get; set; } = string.Empty;
        public string FromName { get; set; } = string.Empty;
        public int LowStockThreshold { get; set; } = 10;
    }

    public class TestEmailDto
    {
        public string Email { get; set; } = string.Empty;
    }
}