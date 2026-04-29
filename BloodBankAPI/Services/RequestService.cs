//using BloodBankAPI.Data;
//using BloodBankAPI.Interfaces;
//using BloodBankAPI.Models;
//using Microsoft.EntityFrameworkCore;

//namespace BloodBankAPI.Services
//{
//    public class RequestService : IRequestService
//    {
//        private readonly AppDbContext _context;
//        private readonly INotificationService _notificationService;

//        public RequestService(AppDbContext context, INotificationService notificationService)
//        {
//            _context = context;
//            _notificationService = notificationService;
//        }

//        public async Task<List<BloodRequest>> GetAllAsync()
//        {
//            return await _context.BloodRequests.ToListAsync();
//        }

//        public async Task<BloodRequest> CreateAsync(BloodRequest request)
//        {
//            // Ensure fields have values
//            request.PatientName = request.PatientName ?? "Unknown";
//            request.HospitalName = request.HospitalName ?? "Unknown";
//            request.Status = "Pending";
//            request.RequestDate = DateTime.UtcNow;

//            _context.BloodRequests.Add(request);
//            await _context.SaveChangesAsync();

//            // Send notification for new request to Admins and Doctors
//            await _notificationService.SendToRole(
//                role: "Admin",
//                title: "🩸 New Blood Request",
//                message: $"New blood request from {request.HospitalName} - Patient: {request.PatientName}, Type: {request.BloodType}, Quantity: {request.Quantity} units",
//                type: "blood_request",
//                relatedId: request.Id,
//                link: "/requests.html"
//            );

//            await _notificationService.SendToRole(
//                role: "Doctor",
//                title: "🩸 New Blood Request",
//                message: $"New blood request from {request.HospitalName} - Patient: {request.PatientName}, Type: {request.BloodType}, Quantity: {request.Quantity} units",
//                type: "blood_request",
//                relatedId: request.Id,
//                link: "/requests.html"
//            );

//            return request;
//        }

//        public async Task<BloodRequest?> ProcessRequest(int id)
//        {
//            var request = await _context.BloodRequests.FindAsync(id);
//            if (request == null) return null;

//            var blood = await _context.BloodUnits
//                .FirstOrDefaultAsync(x => x.BloodType == request.BloodType);

//            if (blood != null && blood.Quantity >= request.Quantity)
//            {
//                blood.Quantity -= request.Quantity;
//                request.Status = "Approved";

//                // Send notification to Admins and Doctors about approval
//                await _notificationService.SendToRole(
//                    role: "Admin",
//                    title: "✅ Request Approved",
//                    message: $"Blood request #{id} has been approved. {request.Quantity} units of {request.BloodType} dispatched to {request.HospitalName}.",
//                    type: "request_approved",
//                    relatedId: id,
//                    link: "/requests.html"
//                );

//                await _notificationService.SendToRole(
//                    role: "Doctor",
//                    title: "✅ Request Approved",
//                    message: $"Blood request #{id} has been approved. {request.Quantity} units of {request.BloodType} dispatched to {request.HospitalName}.",
//                    type: "request_approved",
//                    relatedId: id,
//                    link: "/requests.html"
//                );



//            }
//            else
//            {
//                request.Status = "Rejected";

//                // Send rejection notification
//                await _notificationService.SendToRole(
//                    role: "Admin",
//                    title: "❌ Request Rejected",
//                    message: $"Blood request #{id} could not be fulfilled. Insufficient stock of {request.BloodType}. Current stock: {(blood != null ? blood.Quantity : 0)} units, Required: {request.Quantity} units",
//                    type: "request_rejected",
//                    relatedId: id,
//                    link: "/requests.html"
//                );

//                await _notificationService.SendToRole(
//                    role: "Doctor",
//                    title: "❌ Request Rejected",
//                    message: $"Blood request #{id} could not be fulfilled. Insufficient stock of {request.BloodType}.",
//                    type: "request_rejected",
//                    relatedId: id,
//                    link: "/requests.html"
//                );
//            }

//            await _context.SaveChangesAsync();
//            return request;
//        }
//    }
//}using BloodBankAPI.Data;
using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class RequestService : IRequestService
    {
        private readonly AppDbContext _context;
        private readonly INotificationService _notificationService;

        public RequestService(AppDbContext context, INotificationService notificationService)
        {
            _context = context;
            _notificationService = notificationService;
        }

        public async Task<List<BloodRequest>> GetAllAsync()
        {
            return await _context.BloodRequests.ToListAsync();
        }

        public async Task<BloodRequest> CreateAsync(BloodRequest request)
        {
            request.PatientName = request.PatientName ?? "Unknown";
            request.HospitalName = request.HospitalName ?? "Unknown";
            request.Status = "Pending";
            request.RequestDate = DateTime.UtcNow;

            _context.BloodRequests.Add(request);
            await _context.SaveChangesAsync();

            // Send notification to Admins and Doctors
            await _notificationService.SendToRole(
                role: "Admin",
                title: "New Blood Request",
                message: $"New blood request from {request.HospitalName} - Patient: {request.PatientName}, Type: {request.BloodType}, Quantity: {request.Quantity} units",
                type: "blood_request",
                relatedId: request.Id,
                link: "/requests.html"
            );

            await _notificationService.SendToRole(
                role: "Doctor",
                title: "New Blood Request",
                message: $"New blood request from {request.HospitalName} - Patient: {request.PatientName}, Type: {request.BloodType}, Quantity: {request.Quantity} units",
                type: "blood_request",
                relatedId: request.Id,
                link: "/requests.html"
            );

            return request;
        }

        public async Task<BloodRequest?> ApproveRequest(int id)
        {
            var request = await _context.BloodRequests.FindAsync(id);
            if (request == null) return null;

            // جلب المخزون الحالي لنوع الدم المطلوب
            var bloodUnit = await _context.BloodUnits
                .FirstOrDefaultAsync(x => x.BloodType == request.BloodType);

            // التحقق من وجود كمية كافية
            if (bloodUnit == null || bloodUnit.Quantity < request.Quantity)
            {
                request.Status = "Rejected";
                await _context.SaveChangesAsync();

                // إشعار بالرفض لعدم وجود كمية كافية
                await _notificationService.SendToRole(
                    role: "Admin",
                    title: "Request Rejected - Insufficient Stock",
                    message: $"Request #{id} for {request.Quantity} units of {request.BloodType} could not be fulfilled. Available: {(bloodUnit != null ? bloodUnit.Quantity : 0)} units",
                    type: "request_rejected",
                    relatedId: id,
                    link: "/requests.html"
                );

                return request;
            }

            // ✅ خصم الكمية من المخزون
            bloodUnit.Quantity -= request.Quantity;
            bloodUnit.LastUpdated = DateTime.UtcNow;

            // تحديث حالة الطلب
            request.Status = "Approved";

            await _context.SaveChangesAsync();

            // 🔔 إشعار بالموافقة
            await _notificationService.SendToRole(
                role: "Admin",
                title: "Request Approved",
                message: $"Request #{id} approved. {request.Quantity} units of {request.BloodType} deducted from inventory.",
                type: "request_approved",
                relatedId: id,
                link: "/requests.html"
            );

            await _notificationService.SendToRole(
                role: "Doctor",
                title: "Request Approved",
                message: $"Request #{id} approved. {request.Quantity} units of {request.BloodType} will be dispatched to {request.HospitalName}.",
                type: "request_approved",
                relatedId: id,
                link: "/requests.html"
            );

            // 🔔 التحقق من نقص المخزون بعد الخصم
            if (bloodUnit.Quantity <= (bloodUnit.MinimumThreshold > 0 ? bloodUnit.MinimumThreshold : 10))
            {
                await _notificationService.SendLowStockAlert(bloodUnit.BloodType, bloodUnit.Quantity, bloodUnit.MinimumThreshold);
            }

            return request;
        }

        public async Task<BloodRequest?> RejectRequest(int id, string reason = "Insufficient stock")
        {
            var request = await _context.BloodRequests.FindAsync(id);
            if (request == null) return null;

            request.Status = "Rejected";
            await _context.SaveChangesAsync();

            await _notificationService.SendToRole(
                role: "Admin",
                title: "Request Rejected",
                message: $"Request #{id} was rejected. Reason: {reason}",
                type: "request_rejected",
                relatedId: id,
                link: "/requests.html"
            );

            return request;
        }

        // الاحتفاظ بالدالة القديمة للتوافق
        public async Task<BloodRequest?> ProcessRequest(int id)
        {
            return await ApproveRequest(id);
        }
    }
}