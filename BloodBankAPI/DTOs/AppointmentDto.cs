// DTOs/AppointmentDto.cs
namespace BloodBankAPI.DTOs
{
    public class AppointmentDto
    {
        public int DonorId { get; set; }
        public string BloodType { get; set; } = string.Empty;
        public DateTime AppointmentDate { get; set; }
        public string Time { get; set; } = string.Empty;
        public string? Notes { get; set; }
    }
}