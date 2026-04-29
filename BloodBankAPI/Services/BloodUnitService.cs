using BloodBankAPI.Data;
using BloodBankAPI.Interfaces;
using BloodBankAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace BloodBankAPI.Services
{
    public class BloodUnitService : IBloodUnitService
    {
        private readonly AppDbContext _context;

        public BloodUnitService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<List<BloodUnit>> GetAllAsync()
        {
            return await _context.BloodUnits.ToListAsync();
        }

        public async Task<BloodUnit?> GetByIdAsync(int id)
        {
            return await _context.BloodUnits.FindAsync(id);
        }

        public async Task<BloodUnit?> GetByBloodTypeAsync(string bloodType)
        {
            return await _context.BloodUnits
                .FirstOrDefaultAsync(x => x.BloodType == bloodType);
        }

        public async Task<BloodUnit> AddAsync(BloodUnit bloodUnit)
        {
            bloodUnit.LastUpdated = DateTime.Now;
            _context.BloodUnits.Add(bloodUnit);
            await _context.SaveChangesAsync();
            return bloodUnit;
        }

        public async Task<BloodUnit?> UpdateQuantityAsync(int id, int quantity)
        {
            var bloodUnit = await _context.BloodUnits.FindAsync(id);
            if (bloodUnit == null) return null;

            bloodUnit.Quantity = quantity;
            bloodUnit.LastUpdated = DateTime.Now;
            await _context.SaveChangesAsync();
            return bloodUnit;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var bloodUnit = await _context.BloodUnits.FindAsync(id);
            if (bloodUnit == null) return false;

            _context.BloodUnits.Remove(bloodUnit);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<int> GetTotalUnitsAsync()
        {
            return await _context.BloodUnits.SumAsync(x => x.Quantity);
        }
    }
}