using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface INotificationService
    {
        // User Notifications
        Task<UserNotification> SendToUser(int userId, string title, string message, string type, int? relatedId = null, string? link = null);
        Task SendToRole(string role, string title, string message, string type, int? relatedId = null, string? link = null);  // أضف link
        Task SendToBloodTypeDonors(string bloodType, string title, string message, string type, int? relatedId = null, string? link = null);  // أضف link
        Task<List<UserNotification>> GetUserNotifications(int userId, int page = 1, int pageSize = 20);
        Task<int> GetUnreadCount(int userId);
        Task MarkAsRead(int notificationId, int userId);
        Task MarkAllAsRead(int userId);
        Task<bool> DeleteNotification(int notificationId, int userId);

        // Push Notifications
        Task SavePushSubscription(int userId, PushSubscription subscription);
        Task SendPushNotification(int userId, string title, string message, string? icon = null, string? link = null);

        // Templates & Settings
        Task<string> RenderTemplate(string templateType, Dictionary<string, string> variables);
        Task<NotificationSetting> GetUserSettings(int userId);
        Task UpdateUserSettings(int userId, NotificationSetting settings);
        Task SendLowStockAlert(string bloodType, int currentQuantity, int threshold);
    }
}