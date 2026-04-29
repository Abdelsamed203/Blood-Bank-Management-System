using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;
using System.Net;
using System.Net.Mail;

namespace BloodBankAPI.Services
{
    public class EmailService : IEmailService
    {
        private readonly AppDbContext _context;

        public EmailService(AppDbContext context)
        {
            _context = context;
        }

        private async Task EnsureSettingsExist()
        {
            // لو مفيش إعدادات خالص، اخلق الإعدادات الافتراضية
            if (!await _context.EmailSettings.AnyAsync())
            {
                var defaultSettings = new List<EmailSetting>
                {
                    new EmailSetting { SettingKey = "SMTP_Host", SettingValue = "smtp-relay.brevo.com" },
                    new EmailSetting { SettingKey = "SMTP_Port", SettingValue = "587" },
                    new EmailSetting { SettingKey = "SMTP_User", SettingValue = "" },
                    new EmailSetting { SettingKey = "SMTP_Password", SettingValue = "" },
                    new EmailSetting { SettingKey = "From_Email", SettingValue = "noreply@bbms.com" },
                    new EmailSetting { SettingKey = "From_Name", SettingValue = "BBMS - Blood Bank" },
                    new EmailSetting { SettingKey = "LowStock_Threshold", SettingValue = "10" }
                };
                await _context.EmailSettings.AddRangeAsync(defaultSettings);
                await _context.SaveChangesAsync();
            }
        }

        private async Task<string?> GetSettingValue(string key)
        {
            await EnsureSettingsExist(); // تأكد إن الإعدادات موجودة
            var setting = await _context.EmailSettings.FirstOrDefaultAsync(s => s.SettingKey == key);
            return setting?.SettingValue;
        }

        private async Task LogEmail(string recipientEmail, string? recipientName, string subject, string? body,
                                    string emailType, int? referenceId, string status, string? errorMessage = null)
        {
            var log = new EmailLog
            {
                RecipientEmail = recipientEmail,
                RecipientName = recipientName,
                Subject = subject,
                Body = body,
                EmailType = emailType,
                ReferenceId = referenceId,
                Status = status,
                ErrorMessage = errorMessage,
                SentAt = DateTime.UtcNow
            };

            await _context.EmailLogs.AddAsync(log);
            await _context.SaveChangesAsync();
        }

        private async Task<bool> SendEmail(string toEmail, string? toName, string subject, string htmlBody,
                                           string emailType, int? referenceId)
        {
            try
            {
                var smtpHost = await GetSettingValue("SMTP_Host");
                var smtpPort = int.Parse(await GetSettingValue("SMTP_Port") ?? "587");
                var smtpUser = await GetSettingValue("SMTP_User");
                var smtpPassword = await GetSettingValue("SMTP_Password");
                var fromEmail = await GetSettingValue("From_Email");
                var fromName = await GetSettingValue("From_Name");

                if (string.IsNullOrEmpty(smtpHost) || string.IsNullOrEmpty(smtpUser) || string.IsNullOrEmpty(smtpPassword))
                {
                    Console.WriteLine("⚠️ Email settings not configured. Please update EmailSettings table.");
                    return false;
                }

                using var client = new SmtpClient(smtpHost, smtpPort);
                client.EnableSsl = true;
                client.Credentials = new NetworkCredential(smtpUser, smtpPassword);

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail ?? "noreply@bbms.com", fromName ?? "BBMS"),
                    Subject = subject,
                    Body = htmlBody,
                    IsBodyHtml = true
                };
                mailMessage.To.Add(new MailAddress(toEmail, toName ?? toEmail));

                await client.SendMailAsync(mailMessage);

                await LogEmail(toEmail, toName, subject, htmlBody, emailType, referenceId, "Sent");
                Console.WriteLine($"✅ Email sent to {toEmail}");
                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ Failed to send email to {toEmail}: {ex.Message}");
                await LogEmail(toEmail, toName, subject, htmlBody, emailType, referenceId, "Failed", ex.Message);
                return false;
            }
        }

        public async Task<bool> SendWelcomeEmail(string toEmail, string toName, int donorId)
        {
            var subject = "🎉 Welcome to BBMS - You Can Save Lives!";
            var htmlBody = $@"
                <div style='font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;'>
                    <h2 style='color: #c0392b;'>🩸 Welcome {toName}!</h2>
                    <p>Thank you for registering as a blood donor with <strong>BBMS</strong>.</p>
                    <p>❤️ Every donation can save up to <strong style='color: #c0392b;'>3 lives</strong>.</p>
                    <hr>
                    <h3>What's next?</h3>
                    <ul>
                        <li>✅ Your profile is active</li>
                        <li>✅ We'll notify you for matching requests</li>
                        <li>✅ You can book appointments from your dashboard</li>
                    </ul>
                    <p style='font-size: 12px; color: #888;'>BBMS Team - Saving Lives Together</p>
                </div>";

            return await SendEmail(toEmail, toName, subject, htmlBody, "Welcome", donorId);
        }

        public async Task<bool> SendNewRequestNotification(string bloodType, int quantity, string hospital, string patientName, int requestId)
        {
            var adminAndDoctors = await _context.Users
                .Where(u => u.Role == "Admin" || u.Role == "Doctor")
                .Select(u => u.Email)
                .ToListAsync();

            if (adminAndDoctors.Count == 0) return false;

            var subject = "🚨 NEW BLOOD REQUEST - Action Required";
            var htmlBody = $@"
                <div style='font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;'>
                    <h2 style='color: #e67e22;'>🆕 New Blood Request</h2>
                    <table style='width: 100%;'>
                        <tr><td style='padding: 8px;'><strong>Blood Type:</strong></td><td style='padding: 8px;'>{bloodType}</td></tr>
                        <tr><td style='padding: 8px;'><strong>Quantity:</strong></td><td style='padding: 8px;'>{quantity} units</td></tr>
                        <tr><td style='padding: 8px;'><strong>Hospital:</strong></td><td style='padding: 8px;'>{hospital}</td></tr>
                        <tr><td style='padding: 8px;'><strong>Patient:</strong></td><td style='padding: 8px;'>{patientName}</td></tr>
                    </table>
                    <hr>
                    <p>⚠️ Please login to <strong>approve or reject</strong> this request.</p>
                    <p><a href='https://localhost:7056/requests.html'>Go to Dashboard →</a></p>
                </div>";

            bool allSuccess = true;
            foreach (var email in adminAndDoctors)
            {
                var success = await SendEmail(email, "Admin/Doctor", subject, htmlBody, "NewRequest", requestId);
                if (!success) allSuccess = false;
            }

            return allSuccess;
        }

        public async Task<bool> SendApprovalEmail(string toEmail, string toName, string bloodType, int quantity, string hospital, int requestId)
        {
            var subject = "✅ Blood Request Approved - Ready for Collection";
            var htmlBody = $@"
                <div style='font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;'>
                    <h2 style='color: #27ae60;'>✅ Request Approved!</h2>
                    <p>Dear <strong>{toName}</strong>,</p>
                    <p>Your blood request has been <strong>APPROVED</strong>.</p>
                    <ul>
                        <li>🩸 Blood Type: <strong>{bloodType}</strong></li>
                        <li>📦 Quantity: <strong>{quantity} units</strong></li>
                        <li>🏥 Hospital: <strong>{hospital}</strong></li>
                    </ul>
                    <p>Please visit the hospital to collect the blood units.</p>
                    <p style='font-size: 12px; color: #888;'>BBMS Team</p>
                </div>";

            return await SendEmail(toEmail, toName, subject, htmlBody, "Approval", requestId);
        }

        public async Task<bool> SendRejectionEmail(string toEmail, string toName, string bloodType, int quantity, string reason, int requestId)
        {
            var subject = "❌ Blood Request Update";
            var htmlBody = $@"
                <div style='font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;'>
                    <h2 style='color: #e74c3c;'>❌ Request Declined</h2>
                    <p>Dear <strong>{toName}</strong>,</p>
                    <p>Your blood request has been <strong>declined</strong>.</p>
                    <p><strong>Reason:</strong> {reason}</p>
                    <p>Please submit a new request or contact the hospital.</p>
                </div>";

            return await SendEmail(toEmail, toName, subject, htmlBody, "Rejection", requestId);
        }

        public async Task<bool> SendLowStockAlert(string bloodType, int availableUnits)
        {
            var admins = await _context.Users
                .Where(u => u.Role == "Admin")
                .Select(u => u.Email)
                .ToListAsync();

            if (admins.Count == 0) return false;

            var subject = "⚠️ LOW STOCK ALERT - Blood Bank";
            var htmlBody = $@"
                <div style='font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #fff3cd;'>
                    <h2 style='color: #e74c3c;'>⚠️ Low Stock Warning!</h2>
                    <p>Blood type <strong>{bloodType}</strong> is running critically low.</p>
                    <p>📊 Available units: <span style='color: #e74c3c; font-size: 24px;'>{availableUnits}</span></p>
                    <p>🩸 Please contact donors immediately.</p>
                </div>";

            bool allSuccess = true;
            foreach (var email in admins)
            {
                var success = await SendEmail(email, "Admin", subject, htmlBody, "LowStock", null);
                if (!success) allSuccess = false;
            }

            return allSuccess;
        }

        public async Task CheckAndAlertLowStock()
        {
            var thresholdSetting = await GetSettingValue("LowStock_Threshold");
            var threshold = int.TryParse(thresholdSetting, out var t) ? t : 10;

            var lowStockItems = await _context.BloodUnits
                .Where(b => b.Quantity < threshold)
                .ToListAsync();

            foreach (var item in lowStockItems)
            {
                await SendLowStockAlert(item.BloodType, item.Quantity);
            }
        }
    }
}