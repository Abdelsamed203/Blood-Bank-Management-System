using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using BloodBankAPI.Hubs;

namespace BloodBankAPI.Services
{
    public class NotificationService : INotificationService
    {
        private readonly AppDbContext _context;
        private readonly IHubContext<NotificationHub> _hubContext;
        private readonly IHttpClientFactory _httpClientFactory;

        public NotificationService(
            AppDbContext context,
            IHubContext<NotificationHub> hubContext,
            IHttpClientFactory httpClientFactory)
        {
            _context = context;
            _hubContext = hubContext;
            _httpClientFactory = httpClientFactory;
        }

        public async Task<UserNotification> SendToUser(int userId, string title, string message, string type, int? relatedId = null, string? link = null)
        {
            var notification = new UserNotification
            {
                UserId = userId,
                Title = title,
                Message = message,
                Type = type,
                RelatedId = relatedId,
                Link = link,
                CreatedAt = DateTime.UtcNow,
                IsRead = false
            };

            _context.UserNotifications.Add(notification);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.User(userId.ToString()).SendAsync("ReceiveNotification", new
            {
                id = notification.Id,
                title = notification.Title,
                message = notification.Message,
                type = notification.Type,
                createdAt = notification.CreatedAt,
                link = notification.Link
            });

            return notification;
        }

        public async Task SendToRole(string role, string title, string message, string type, int? relatedId = null, string? link = null)
        {
            var users = await _context.Users
                .Where(u => u.Role == role)
                .Select(u => u.Id)
                .ToListAsync();

            foreach (var userId in users)
            {
                await SendToUser(userId, title, message, type, relatedId, link);
            }
        }

        public async Task SendToBloodTypeDonors(string bloodType, string title, string message, string type, int? relatedId = null, string? link = null)
        {
            var donorIds = await _context.Donors
                .Where(d => d.BloodType == bloodType && d.Status == true)
                .Select(d => d.Id)
                .ToListAsync();

            foreach (var donorId in donorIds)
            {
                await SendToUser(donorId, title, message, type, relatedId, link);
            }
        }

        public async Task<List<UserNotification>> GetUserNotifications(int userId, int page = 1, int pageSize = 20)
        {
            return await _context.UserNotifications
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
        }

        public async Task<int> GetUnreadCount(int userId)
        {
            return await _context.UserNotifications
                .CountAsync(n => n.UserId == userId && !n.IsRead);
        }

        public async Task MarkAsRead(int notificationId, int userId)
        {
            var notification = await _context.UserNotifications
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId);

            if (notification != null && !notification.IsRead)
            {
                notification.IsRead = true;
                notification.ReadAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }

        public async Task MarkAllAsRead(int userId)
        {
            var notifications = await _context.UserNotifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ToListAsync();

            foreach (var notification in notifications)
            {
                notification.IsRead = true;
                notification.ReadAt = DateTime.UtcNow;
            }
            await _context.SaveChangesAsync();
        }

        public async Task<bool> DeleteNotification(int notificationId, int userId)
        {
            var notification = await _context.UserNotifications
                .FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId);

            if (notification == null) return false;

            _context.UserNotifications.Remove(notification);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task SavePushSubscription(int userId, PushSubscription subscription)
        {
            var existing = await _context.PushSubscriptions
                .FirstOrDefaultAsync(s => s.UserId == userId && s.Endpoint == subscription.Endpoint);

            if (existing != null)
            {
                existing.P256dh = subscription.P256dh;
                existing.Auth = subscription.Auth;
                existing.ExpiresAt = subscription.ExpiresAt;
                existing.UserAgent = subscription.UserAgent;
            }
            else
            {
                subscription.UserId = userId;
                subscription.CreatedAt = DateTime.UtcNow;
                _context.PushSubscriptions.Add(subscription);
            }
            await _context.SaveChangesAsync();
        }

        public async Task SendPushNotification(int userId, string title, string message, string? icon = null, string? link = null)
        {
            var subscriptions = await _context.PushSubscriptions
                .Where(s => s.UserId == userId)
                .ToListAsync();

            if (!subscriptions.Any()) return;

            foreach (var sub in subscriptions)
            {
                Console.WriteLine($"Push notification would be sent to user {userId}: {title}");
            }
        }

        public async Task<string> RenderTemplate(string templateType, Dictionary<string, string> variables)
        {
            var template = await _context.NotificationTemplates
                .FirstOrDefaultAsync(t => t.Type == templateType);

            if (template == null) return string.Empty;

            var message = template.MessageTemplate;
            foreach (var variable in variables)
            {
                message = message.Replace($"{{{variable.Key}}}", variable.Value);
            }

            return message;
        }

        public async Task<NotificationSetting> GetUserSettings(int userId)
        {
            var settings = await _context.NotificationSettings
                .FirstOrDefaultAsync(s => s.UserId == userId);

            if (settings == null)
            {
                settings = new NotificationSetting { UserId = userId };
                _context.NotificationSettings.Add(settings);
                await _context.SaveChangesAsync();
            }

            return settings;
        }

        public async Task UpdateUserSettings(int userId, NotificationSetting settings)
        {
            var existing = await GetUserSettings(userId);

            existing.EnableBloodRequest = settings.EnableBloodRequest;
            existing.EnableLowStock = settings.EnableLowStock;
            existing.EnableAppointment = settings.EnableAppointment;
            existing.EnableDonationReminder = settings.EnableDonationReminder;
            existing.EnableEmailNotification = settings.EnableEmailNotification;
            existing.EnablePushNotification = settings.EnablePushNotification;
            existing.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
        }
        public async Task SendLowStockAlert(string bloodType, int currentQuantity, int threshold)
        {
            var admins = await _context.Users
                .Where(u => u.Role == "Admin" || u.Role == "Doctor")
                .Select(u => u.Id)
                .ToListAsync();

            string title = "⚠️ Low Stock Alert";
            string message = $"Blood type {bloodType} is running low! Current stock: {currentQuantity} units (Threshold: {threshold} units). Please restock soon.";

            if (currentQuantity <= 3)
            {
                title = "🚨 CRITICAL LOW STOCK!";
                message = $"EMERGENCY: Blood type {bloodType} has only {currentQuantity} units left! Immediate action required!";
            }
            else if (currentQuantity <= 5)
            {
                title = "🔴 URGENT: Low Stock Alert";
                message = $"URGENT: Blood type {bloodType} has only {currentQuantity} units remaining. Please restock immediately.";
            }

            foreach (var adminId in admins)
            {
                await SendToUser(
                    userId: adminId,
                    title: title,
                    message: message,
                    type: "low_stock",
                    relatedId: null,
                    link: "/inventory.html"
                );
            }
        }
    }
}