namespace BloodBankAPI.Interfaces
{
    public interface IEmailService
    {
        Task<bool> SendWelcomeEmail(string toEmail, string toName, int donorId);
        Task<bool> SendNewRequestNotification(string bloodType, int quantity, string hospital, string patientName, int requestId);
        Task<bool> SendApprovalEmail(string toEmail, string toName, string bloodType, int quantity, string hospital, int requestId);
        Task<bool> SendRejectionEmail(string toEmail, string toName, string bloodType, int quantity, string reason, int requestId);
        Task<bool> SendLowStockAlert(string bloodType, int availableUnits);
        Task CheckAndAlertLowStock();
    }
}