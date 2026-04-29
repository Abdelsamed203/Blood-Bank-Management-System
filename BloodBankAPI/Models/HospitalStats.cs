using System.ComponentModel.DataAnnotations;

namespace BloodBankAPI.Models
{
    public class HospitalStats
    {
        [Key]
        public int Id { get; set; }

        public int TotalBeds { get; set; } = 500;

        public int AvailableBeds { get; set; } = 127;

        public int AdmittedToday { get; set; } = 248;

        public int DischargedToday { get; set; } = 139;

        public double OccupancyRate { get; set; } = 74.6;

        public DateTime LastUpdated { get; set; } = DateTime.Now;
    }
}