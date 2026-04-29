// ========================================
// HOSPITAL PAGE SCRIPT - WITH ROLE PERMISSIONS
// ========================================

const HOSPITAL_API = "https://localhost:7074/api/Hospital";
const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";

let hospitalStats = null;
let currentEditType = null;
let hospitalChart = null;

// ========================================
// ROLE PERMISSIONS FUNCTIONS
// ========================================

function getUserRole() {
    const user = localStorage.getItem('user');
    if (user) {
        try {
            return JSON.parse(user).role || 'Staff';
        } catch (e) { }
    }
    return 'Staff';
}

function hasRole(roles) {
    const userRole = getUserRole();
    return roles.includes(userRole);
}

function canEditHospital() {
    // فقط Admin يقدر يعدل بيانات المستشفى
    return hasRole(['Admin']);
}

function isAdmin() {
    return hasRole(['Admin']);
}

function isDoctor() {
    return hasRole(['Admin', 'Doctor']);
}

function isStaff() {
    return hasRole(['Admin', 'Staff']);
}

// ========================================
// APPLY PERMISSIONS
// ========================================

function applyHospitalPermissions() {
    const userRole = getUserRole();
    console.log("🔐 Hospital page - User role:", userRole);

    // إخفاء أزرار التعديل إذا كان مش Admin
    if (!canEditHospital()) {
        setTimeout(() => {
            document.querySelectorAll('.edit-btn, .edit-icon-btn, [onclick*="openEditModal"]').forEach(btn => {
                btn.style.display = 'none';
            });
            console.log("✅ Edit buttons hidden for", userRole);
        }, 300);

        // إضافة رسالة توضيحية
        addViewOnlyMessage();
    }

    // إضافة أيقونة الصلاحية
    addRoleBadge();
}

function addViewOnlyMessage() {
    const pageHeader = document.querySelector('.page-header');
    if (pageHeader && !document.querySelector('.view-only-message')) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'view-only-message';
        msgDiv.style.cssText = `
            background: rgba(168, 85, 247, 0.1);
            border: 1px solid rgba(168, 85, 247, 0.3);
            border-radius: 12px;
            padding: 10px 15px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 13px;
            color: #a855f7;
        `;
        msgDiv.innerHTML = `
            <i class="fa-solid fa-eye"></i>
            <span>You are in <strong>View Only</strong> mode. Only Admin can edit hospital data.</span>
        `;
        pageHeader.parentNode.insertBefore(msgDiv, pageHeader.nextSibling);
    }
}

function addRoleBadge() {
    const userRole = getUserRole();
    const userInfoSide = document.querySelector('.user-info-side');

    if (userInfoSide && !document.querySelector('.role-badge')) {
        const roleBadge = document.createElement('div');
        roleBadge.className = 'role-badge';

        let icon = 'fa-eye';
        let color = '#3b82f6';
        let text = 'Staff (View Only)';

        if (userRole === 'Admin') {
            icon = 'fa-crown';
            color = '#fbbf24';
            text = 'Admin (Full Access)';
        } else if (userRole === 'Doctor') {
            icon = 'fa-stethoscope';
            color = '#22c55e';
            text = 'Doctor';
        } else if (userRole === 'Staff') {
            icon = 'fa-eye';
            color = '#3b82f6';
            text = 'Staff (View Only)';
        }

        roleBadge.innerHTML = `<i class="fa-solid ${icon}" style="margin-right: 5px;"></i> ${text}`;
        roleBadge.style.cssText = `
            display: inline-flex;
            align-items: center;
            background: ${color}20;
            color: ${color};
            padding: 4px 10px;
            border-radius: 20px;
            font-size: 10px;
            font-weight: 600;
            margin-top: 5px;
            gap: 5px;
        `;
        userInfoSide.appendChild(roleBadge);
    }
}

// ========================================
// HELPER FUNCTIONS
// ========================================

function getToken() {
    return localStorage.getItem('token');
}

function authHeaders() {
    const token = getToken();
    return {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
    };
}

function showToast(message, isError) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<i class="fa-solid ' + (isError ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ========================================
// UPDATE SIDEBAR BADGES
// ========================================

async function updateSidebarBadges() {
    try {
        // جلب عدد المتبرعين الحقيقي
        const donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1", {
            method: 'GET',
            headers: authHeaders()
        });
        if (donorsRes.ok) {
            const totalCount = donorsRes.headers.get('X-Total-Count');
            const totalDonors = totalCount ? parseInt(totalCount) : 0;
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = totalDonors;
            console.log(`✅ Donors badge updated: ${totalDonors}`);
        }

        // جلب عدد الطلبات المعلقة
        const requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=200", {
            method: 'GET',
            headers: authHeaders()
        });
        if (requestsRes.ok) {
            const requests = await requestsRes.json();
            const pending = requests.filter(r => r.status === "Pending" || r.status === "pending").length;
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
            console.log(`✅ Requests badge updated: ${pending} pending`);
        }

        // جلب عدد الإشعارات غير المقروءة
        const notifRes = await fetch(NOTIFICATION_API + '/unread', {
            method: 'GET',
            headers: authHeaders()
        });
        if (notifRes.ok) {
            const unread = await notifRes.json();
            const notifBadge = document.getElementById('notifBadge');
            if (notifBadge) {
                if (unread.length > 0) {
                    notifBadge.innerText = unread.length;
                    notifBadge.style.display = 'inline-block';
                } else {
                    notifBadge.innerText = '0';
                    notifBadge.style.display = 'none';
                }
            }
            console.log(`🔔 Notifications badge updated: ${unread.length}`);
        }
    } catch (error) {
        console.error("Error updating badges:", error);
    }
}

// ========================================
// LOAD HOSPITAL STATS FROM API
// ========================================

async function loadHospitalStats() {
    try {
        console.log("🔄 Loading hospital stats from API...");

        const response = await fetch(`${HOSPITAL_API}/stats`, {
            method: 'GET',
            headers: authHeaders()
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        hospitalStats = await response.json();
        console.log("✅ Hospital stats loaded:", hospitalStats);

        updateUI();

    } catch (error) {
        console.error("❌ Error loading hospital stats:", error);
        showToast("Failed to load hospital data", true);

        // Fallback data in case API fails
        hospitalStats = {
            totalBeds: 500,
            availableBeds: 127,
            occupancyRate: 74.6,
            admittedToday: 248,
            dischargedToday: 139,
            lastUpdated: new Date().toISOString()
        };
        updateUI();
    }
}

// ========================================
// UPDATE UI WITH REAL DATA
// ========================================

function updateUI() {
    if (!hospitalStats) return;

    console.log("Updating UI with:", hospitalStats);

    // Update stats cards
    const totalBedsEl = document.getElementById('totalBeds');
    const availableBedsEl = document.getElementById('availableBeds');
    const occupancyRateEl = document.getElementById('occupancyRate');
    const lastUpdatedEl = document.getElementById('lastUpdated');

    if (totalBedsEl) totalBedsEl.innerText = hospitalStats.totalBeds || 0;
    if (availableBedsEl) availableBedsEl.innerText = hospitalStats.availableBeds || 0;
    if (occupancyRateEl) occupancyRateEl.innerText = (hospitalStats.occupancyRate || 0).toFixed(1) + '%';
    if (lastUpdatedEl) lastUpdatedEl.innerText = formatDate(hospitalStats.lastUpdated);

    // Update capacity display
    const displayTotalBedsEl = document.getElementById('displayTotalBeds');
    const displayAvailableBedsEl = document.getElementById('displayAvailableBeds');
    const occupiedBedsEl = document.getElementById('occupiedBeds');

    if (displayTotalBedsEl) displayTotalBedsEl.innerText = hospitalStats.totalBeds || 0;
    if (displayAvailableBedsEl) displayAvailableBedsEl.innerText = hospitalStats.availableBeds || 0;
    if (occupiedBedsEl) {
        const occupied = (hospitalStats.totalBeds || 0) - (hospitalStats.availableBeds || 0);
        occupiedBedsEl.innerText = occupied;
    }

    // Update occupancy progress
    const occupancyPercent = hospitalStats.occupancyRate || 0;
    const occupancyPercentEl = document.getElementById('occupancyPercent');
    const occupancyFillEl = document.getElementById('occupancyFill');

    if (occupancyPercentEl) occupancyPercentEl.innerText = occupancyPercent.toFixed(1) + '%';
    if (occupancyFillEl) occupancyFillEl.style.width = occupancyPercent + '%';

    // Update admissions and discharges
    const admittedTodayEl = document.getElementById('admittedToday');
    const dischargedTodayEl = document.getElementById('dischargedToday');

    if (admittedTodayEl) admittedTodayEl.innerText = hospitalStats.admittedToday || 0;
    if (dischargedTodayEl) dischargedTodayEl.innerText = hospitalStats.dischargedToday || 0;

    // Generate weekly stats
    generateWeeklyStats();
}

// ========================================
// GENERATE WEEKLY STATS
// ========================================

function generateWeeklyStats() {
    // Weekly data (can be expanded to come from API later)
    const weeklyAdmissions = [45, 52, 48, 61, 55, 49, 53];
    const weeklyDischarges = [42, 48, 45, 58, 52, 46, 50];

    const totalAdmittedWeek = weeklyAdmissions.reduce((a, b) => a + b, 0);
    const totalDischargedWeek = weeklyDischarges.reduce((a, b) => a + b, 0);
    const totalAdmittedMonth = totalAdmittedWeek * 4;
    const totalDischargedMonth = totalDischargedWeek * 4;

    const admittedWeekEl = document.getElementById('admittedWeek');
    const admittedMonthEl = document.getElementById('admittedMonth');
    const dischargedWeekEl = document.getElementById('dischargedWeek');
    const dischargedMonthEl = document.getElementById('dischargedMonth');

    if (admittedWeekEl) admittedWeekEl.innerText = totalAdmittedWeek;
    if (admittedMonthEl) admittedMonthEl.innerText = totalAdmittedMonth;
    if (dischargedWeekEl) dischargedWeekEl.innerText = totalDischargedWeek;
    if (dischargedMonthEl) dischargedMonthEl.innerText = totalDischargedMonth;

    initHospitalChart(weeklyAdmissions, weeklyDischarges);
}

// ========================================
// INITIALIZE CHART
// ========================================

function initHospitalChart(admissions, discharges) {
    const ctx = document.getElementById('hospitalChart');
    if (!ctx) {
        console.error("Canvas element 'hospitalChart' not found!");
        return;
    }

    if (hospitalChart) {
        hospitalChart.destroy();
        hospitalChart = null;
    }

    const chartTypeSelect = document.getElementById('chartType');
    const chartType = chartTypeSelect ? chartTypeSelect.value : 'both';
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    let datasets = [];

    if (chartType === 'both' || chartType === 'admissions') {
        datasets.push({
            label: 'Admissions',
            data: admissions,
            borderColor: '#22c55e',
            backgroundColor: 'rgba(34, 197, 94, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#22c55e',
            pointBorderColor: '#fff',
            pointRadius: 4,
            pointHoverRadius: 6
        });
    }

    if (chartType === 'both' || chartType === 'discharges') {
        datasets.push({
            label: 'Discharges',
            data: discharges,
            borderColor: '#a855f7',
            backgroundColor: 'rgba(168, 85, 247, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#a855f7',
            pointBorderColor: '#fff',
            pointRadius: 4,
            pointHoverRadius: 6
        });
    }

    try {
        hospitalChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: days,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#a0a0c0', font: { size: 11 } }
                    },
                    tooltip: {
                        backgroundColor: '#1a0a40',
                        titleColor: '#a855f7',
                        bodyColor: '#fff',
                        callbacks: {
                            label: function (context) {
                                return context.dataset.label + ': ' + context.raw;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        grid: { color: 'rgba(168, 85, 247, 0.1)' },
                        ticks: { color: '#a0a0c0', stepSize: 20 }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#a0a0c0' }
                    }
                }
            }
        });
        console.log("✅ Hospital chart initialized successfully");
    } catch (error) {
        console.error("Error creating chart:", error);
    }
}

// ========================================
// EDIT FUNCTIONS (WITH API CALLS)
// ========================================

function openEditModal(type) {
    if (!hospitalStats) {
        showToast("Data not loaded yet", true);
        return;
    }

    if (!canEditHospital()) {
        showToast("Only Admin can edit hospital data", true);
        return;
    }

    currentEditType = type;
    const modal = document.getElementById('editModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalLabel = document.getElementById('modalLabel');
    const editValue = document.getElementById('editValue');

    let currentValue = 0;
    let title = '';
    let label = '';

    switch (type) {
        case 'beds':
            title = 'Edit Available Beds';
            label = 'Available Beds';
            currentValue = hospitalStats.availableBeds;
            break;
        case 'admitted':
            title = 'Edit Admitted Today';
            label = 'Admitted Today';
            currentValue = hospitalStats.admittedToday;
            break;
        case 'discharged':
            title = 'Edit Discharged Today';
            label = 'Discharged Today';
            currentValue = hospitalStats.dischargedToday;
            break;
        default:
            return;
    }

    if (modalTitle) modalTitle.innerHTML = `<i class="fa-solid fa-pen"></i> ${title}`;
    if (modalLabel) modalLabel.innerText = label;
    if (editValue) editValue.value = currentValue;
    if (modal) modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('editModal');
    if (modal) modal.classList.remove('show');
    currentEditType = null;
}

async function saveEdit() {
    if (!canEditHospital()) {
        showToast("Only Admin can edit hospital data", true);
        return;
    }

    const editValue = document.getElementById('editValue');
    if (!editValue) return;

    const newValue = parseInt(editValue.value);

    if (isNaN(newValue) || newValue < 0) {
        showToast("Please enter a valid number", true);
        return;
    }

    try {
        let url = '';

        switch (currentEditType) {
            case 'beds':
                url = `${HOSPITAL_API}/beds/${newValue}`;
                break;
            case 'admitted':
                url = `${HOSPITAL_API}/admitted/${newValue}`;
                break;
            case 'discharged':
                url = `${HOSPITAL_API}/discharged/${newValue}`;
                break;
            default:
                return;
        }

        console.log(`Sending PUT request to: ${url}`);

        const response = await fetch(url, {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            const updated = await response.json();
            hospitalStats = updated;
            updateUI();
            closeModal();
            showToast("Updated successfully", false);
            console.log("✅ Update successful:", updated);
        } else {
            const errorText = await response.text();
            console.error("Update failed:", errorText);
            showToast("Failed to update", true);
        }
    } catch (error) {
        console.error("Error saving edit:", error);
        showToast("Connection error", true);
    }
}

function refreshStats() {
    loadHospitalStats();
    showToast("Data refreshed", false);
}

// ========================================
// CHART TYPE CHANGE
// ========================================

function initChartTypeSelector() {
    const chartType = document.getElementById('chartType');
    if (chartType) {
        chartType.addEventListener('change', () => {
            const weeklyAdmissions = [45, 52, 48, 61, 55, 49, 53];
            const weeklyDischarges = [42, 48, 45, 58, 52, 46, 50];
            initHospitalChart(weeklyAdmissions, weeklyDischarges);
        });
    }
}

// ========================================
// LOAD USER DATA
// ========================================

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            const userNameEl = document.getElementById('userName');
            const userEmailEl = document.getElementById('userEmail');
            const userAvatarEl = document.getElementById('userAvatar');
            const savedAvatar = localStorage.getItem('avatar');

            if (userNameEl) userNameEl.innerText = user.name || 'Admin';
            if (userEmailEl) userEmailEl.innerText = user.email || 'admin@bbms.com';

            if (userAvatarEl) {
                if (savedAvatar && savedAvatar !== 'null') {
                    userAvatarEl.style.backgroundImage = `url(${savedAvatar})`;
                    userAvatarEl.style.backgroundSize = 'cover';
                    userAvatarEl.style.backgroundPosition = 'center';
                    userAvatarEl.style.backgroundColor = 'transparent';
                    userAvatarEl.innerText = '';
                } else {
                    userAvatarEl.style.backgroundImage = '';
                    userAvatarEl.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
                    userAvatarEl.innerText = (user.name || 'A').charAt(0).toUpperCase();
                }
            }

            console.log(`✅ User data loaded: ${user.name} - Role: ${user.role}`);
        } catch (e) {
            console.error("Error loading user data:", e);
        }
    }
}

// ========================================
// LOGOUT
// ========================================

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('avatar');
    localStorage.removeItem('lastLogin');
    window.location.href = 'index.html';
}

// ========================================
// SIDEBAR TOGGLE
// ========================================
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('overlay');
    if (sidebar) {
        sidebar.classList.toggle('closed');
        if (overlay) overlay.classList.toggle('active');
        localStorage.setItem('sidebar', sidebar.classList.contains('closed') ? 'closed' : 'open');
    }
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    console.log("🏥 Hospital page loaded");
    loadUserData();
    updateSidebarBadges();
    loadHospitalStats();
    initChartTypeSelector();
    applyHospitalPermissions();

    // Force update sidebar badges
    if (typeof updateSidebarBadges === 'function') {
        setTimeout(() => {
            updateSidebarBadges();
        }, 500);
    }

    // Sidebar toggle setup
    const toggleBtn = document.getElementById('toggleSidebar');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('overlay');

    if (toggleBtn && sidebar) {
        if (localStorage.getItem('sidebar') === 'closed') {
            sidebar.classList.add('closed');
            if (overlay) overlay.classList.add('active');
        }
        toggleBtn.onclick = toggleSidebar;
    }

    if (overlay) {
        overlay.onclick = () => {
            const sidebar = document.querySelector('.sidebar');
            if (sidebar) sidebar.classList.add('closed');
            overlay.classList.remove('active');
            localStorage.setItem('sidebar', 'closed');
        };
    }
});