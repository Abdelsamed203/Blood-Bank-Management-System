using BloodBankAPI.Models;

namespace BloodBankAPI.Interfaces
{
    public interface IHospitalService
    {
        Task<HospitalStats> GetStatsAsync();
        Task<HospitalStats> UpdateStatsAsync(HospitalStats stats);
        Task<HospitalStats> UpdateAdmittedToday(int count);
        Task<HospitalStats> UpdateDischargedToday(int count);
        Task<HospitalStats> UpdateAvailableBeds(int count);
    }
}