namespace BloodBankAPI.DTOs
{
    public class CreateRequestDto
    {
        public string PatientName { get; set; } = string.Empty;
        public string BloodType { get; set; } = string.Empty;
        public int Quantity { get; set; } = 1;
        public string Hospital { get; set; } = string.Empty;
        public string? Notes { get; set; }
    }
}