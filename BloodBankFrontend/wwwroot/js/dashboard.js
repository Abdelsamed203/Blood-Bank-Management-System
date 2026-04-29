// ========================================
// API CONFIGURATION
// ========================================
const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const INVENTORY_API = "https://localhost:7074/api/BloodUnit";
const USER_API = "https://localhost:7074/api/Auth/current";
const NOTIFICATION_API_URL = "https://localhost:7074/api/Notification";
const HOSPITAL_API = "https://localhost:7074/api/Hospital/stats";

// ========================================
// LOADING INDICATORS
// ========================================
let loadingCount = 0;

function showGlobalLoading() {
    loadingCount++;
    const loader = document.getElementById('globalLoader');
    if (loader) loader.style.display = 'flex';
}

function hideGlobalLoading() {
    loadingCount--;
    if (loadingCount <= 0) {
        const loader = document.getElementById('globalLoader');
        if (loader) loader.style.display = 'none';
        loadingCount = 0;
    }
}

function showSectionLoading(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.innerHTML = '<div class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i><p>Loading...</p></div>';
    }
}

// ========================================
// CACHE FUNCTIONS (تخزين مؤقت للبيانات)
// ========================================
const CACHE_DURATION = 30000; // 30 ثانية
const cache = {};

function getCachedData(key) {
    const cached = cache[key];
    if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
        console.log(`✅ Using cached data for: ${key}`);
        return cached.data;
    }
    return null;
}

function setCachedData(key, data) {
    cache[key] = {
        data: data,
        timestamp: Date.now()
    };
}

// ========================================
// 1. UPDATE DATE
// ========================================
function updateDate() {
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        const now = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.innerText = now.toLocaleDateString('en-US', options);
    }
}

// ========================================
// 2. SHOW TOAST NOTIFICATION
// ========================================
function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 30px;
        background: ${isError ? '#ff2d6f' : '#1e1a3a'};
        backdrop-filter: blur(12px);
        padding: 12px 24px;
        border-radius: 50px;
        color: white;
        font-size: 14px;
        z-index: 9999;
        border: 1px solid rgba(168, 85, 247, 0.4);
        font-family: 'Inter', sans-serif;
    `;
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ========================================
// 3. ANIMATE NUMBER COUNT
// ========================================
function animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    if (!element) return;

    let start = 0;
    let duration = 500; // أقل من 800 عشان أسرع
    let stepTime = 20;
    let steps = duration / stepTime;
    let increment = targetValue / steps;
    let current = 0;

    const interval = setInterval(() => {
        current += increment;
        if (current >= targetValue) {
            element.innerText = targetValue.toLocaleString();
            clearInterval(interval);
        } else {
            element.innerText = Math.floor(current).toLocaleString();
        }
    }, stepTime);
}

// ========================================
// 4. AVATAR FUNCTIONS
// ========================================
function updateAvatarInSidebar(avatarUrl) {
    const userAvatar = document.getElementById('userAvatar');
    if (!userAvatar) return;
    
    if (avatarUrl && avatarUrl !== 'null' && avatarUrl !== 'undefined' && avatarUrl !== '') {
        userAvatar.style.backgroundImage = 'url(' + avatarUrl + ')';
        userAvatar.style.backgroundSize = 'cover';
        userAvatar.style.backgroundPosition = 'center';
        userAvatar.style.backgroundColor = 'transparent';
        userAvatar.innerText = '';
    } else {
        const savedUser = localStorage.getItem('user');
        let userName = 'A';
        if (savedUser) {
            try {
                const user = JSON.parse(savedUser);
                userName = user.name || user.fullName || 'A';
            } catch(e) {}
        }
        const firstLetter = userName.charAt(0).toUpperCase();
        userAvatar.style.backgroundImage = '';
        userAvatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
        userAvatar.innerText = firstLetter;
    }
}

async function loadAvatarForDashboard() {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;
        
        const response = await fetch('https://localhost:7074/api/Auth/get-avatar', {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const result = await response.json();
            if (result.avatarUrl && result.avatarUrl !== 'null' && result.avatarUrl !== 'undefined') {
                localStorage.setItem('avatar', result.avatarUrl);
                updateAvatarInSidebar(result.avatarUrl);
            } else {
                const savedAvatar = localStorage.getItem('avatar');
                if (savedAvatar && savedAvatar !== 'null' && savedAvatar !== 'undefined') {
                    updateAvatarInSidebar(savedAvatar);
                } else {
                    updateAvatarInSidebar(null);
                }
            }
        }
    } catch (error) {
        console.error("Error loading avatar:", error);
        const savedAvatar = localStorage.getItem('avatar');
        if (savedAvatar && savedAvatar !== 'null' && savedAvatar !== 'undefined') {
            updateAvatarInSidebar(savedAvatar);
        }
    }
}

// ========================================
// 5. FETCH ALL DATA IN PARALLEL (أسرع تحميل)
// ========================================
async function loadDashboardData() {
    showGlobalLoading();
    
    try {
        // جلب البيانات بالتوازي - أسرع طريقة
        const [donorsRes, requestsRes, bloodUnitsRes, hospitalStatsRes] = await Promise.all([
            fetch(DONOR_API + "?page=1&pageSize=1000", { headers: { 'Content-Type': 'application/json' } }).catch(e => ({ ok: false })),
            fetch(REQUEST_API + "?page=1&pageSize=1000", { headers: { 'Content-Type': 'application/json' } }).catch(e => ({ ok: false })),
            fetch(INVENTORY_API + "?page=1&pageSize=1000", { headers: { 'Content-Type': 'application/json' } }).catch(e => ({ ok: false })),
            fetch(HOSPITAL_API, { 
                headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token'), 'Content-Type': 'application/json' }
            }).catch(e => ({ ok: false }))
        ]);
        
        // معالجة المتبرعين
        let donors = [];
        let totalDonors = 0;
        let activeDonors = 0;
        if (donorsRes.ok) {
            donors = await donorsRes.json();
            totalDonors = donors.length || 0;
            activeDonors = donors.filter(d => d.status === true || d.status === "active").length || 0;
        }
        animateNumber('donors', totalDonors);
        const activeElement = document.getElementById('activeDonors');
        if (activeElement) activeElement.innerText = activeDonors;
        
        // معالجة الطلبات
        let requests = [];
        let pending = 0;
        let approved = 0;
        if (requestsRes.ok) {
            requests = await requestsRes.json();
            const requestsArray = Array.isArray(requests) ? requests : [];
            pending = requestsArray.filter(r => r.status === "Pending" || r.status === "pending").length;
            approved = requestsArray.filter(r => r.status === "Approved" || r.status === "approved").length;
        }
        animateNumber('pending', pending);
        animateNumber('approved', approved);
        
        // معالجة وحدات الدم
        let totalUnits = 0;
        if (bloodUnitsRes.ok) {
            const units = await bloodUnitsRes.json();
            const unitsArray = Array.isArray(units) ? units : [];
            totalUnits = unitsArray.reduce((sum, u) => sum + (u.quantity || u.Quantity || 0), 0);
        }
        animateNumber('blood', totalUnits);
        
        // معالجة إحصائيات المستشفى
        if (hospitalStatsRes.ok) {
            const stats = await hospitalStatsRes.json();
            const occupancyRate = stats.occupancyRate || 74.6;
            document.getElementById('occupancyRate').innerText = occupancyRate.toFixed(1) + '%';
            document.getElementById('occupancyBar').style.width = occupancyRate + '%';
            document.getElementById('availableBeds').innerText = stats.availableBeds || 127;
            document.getElementById('inToday').innerText = stats.admittedToday || 248;
            document.getElementById('outToday').innerText = stats.dischargedToday || 139;
        } else {
            useFallbackHospitalData();
        }
        
        console.log(`✅ Dashboard data loaded: Donors=${totalDonors}, Requests=${pending}/${approved}, Units=${totalUnits}`);
        
    } catch (error) {
        console.error("Error loading dashboard data:", error);
        showToast("Some data failed to load", true);
    } finally {
        hideGlobalLoading();
    }
}

// ========================================
// 6. LOAD BLOOD STOCK (منفصل)
// ========================================
async function loadBloodStock() {
    try {
        const cached = getCachedData('bloodStock');
        if (cached) {
            renderBloodStock(cached);
            return;
        }
        
        const response = await fetch(INVENTORY_API + "?page=1&pageSize=100", {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
            const units = await response.json();
            setCachedData('bloodStock', units);
            renderBloodStock(units);
        }
    } catch (error) {
        console.error("Error loading blood stock:", error);
        const container = document.getElementById('stockList');
        if (container) container.innerHTML = '<div class="empty-state">Failed to load stock data</div>';
    }
}

function renderBloodStock(units) {
    const container = document.getElementById('stockList');
    if (!container) return;
    
    if (units && units.length > 0) {
        let html = '';
        for (let i = 0; i < units.length; i++) {
            const unit = units[i];
            const bloodType = unit.bloodType;
            const quantity = unit.quantity || 0;
            let quantityClass = 'low';
            if (quantity > 30) quantityClass = 'high';
            else if (quantity > 10) quantityClass = 'medium';
            
            let bloodClass = '';
            if (bloodType === 'A+' || bloodType === 'A-') bloodClass = 'Aplus';
            else if (bloodType === 'B+' || bloodType === 'B-') bloodClass = 'Bplus';
            else if (bloodType === 'O+' || bloodType === 'O-') bloodClass = 'Oplus';
            else if (bloodType === 'AB+' || bloodType === 'AB-') bloodClass = 'ABplus';
            
            html += `
                <div class="stock-item">
                    <div class="stock-info">
                        <span class="stock-blood ${bloodClass}">${bloodType}</span>
                        <span class="stock-name">Blood Type</span>
                    </div>
                    <div class="stock-quantity ${quantityClass}">${quantity} units</div>
                </div>
            `;
        }
        container.innerHTML = html;
    } else {
        container.innerHTML = '<div class="empty-state">No stock data available</div>';
    }
}

// ========================================
// 7. LOAD RECENT REQUESTS
// ========================================
async function loadRecentRequests() {
    try {
        const cached = getCachedData('recentRequests');
        if (cached) {
            renderRecentRequests(cached);
            return;
        }
        
        const response = await fetch(REQUEST_API + "?page=1&pageSize=5", {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
            const requests = await response.json();
            setCachedData('recentRequests', requests);
            renderRecentRequests(requests);
        }
    } catch (error) {
        console.error("Error loading recent requests:", error);
        const container = document.getElementById('recentRequestsList');
        if (container) container.innerHTML = '<div class="empty-state">Failed to load requests</div>';
    }
}

function renderRecentRequests(requests) {
    const container = document.getElementById('recentRequestsList');
    if (!container) return;
    
    if (requests && requests.length > 0) {
        let html = '';
        for (let i = 0; i < requests.length; i++) {
            const r = requests[i];
            const bloodType = r.bloodType || r.BloodType || '??';
            const status = r.status || 'Pending';
            const patientName = r.patientName || r.PatientName || 'Patient';
            
            let bloodClass = '';
            if (bloodType === 'A+' || bloodType === 'A-') bloodClass = 'Aplus';
            else if (bloodType === 'B+' || bloodType === 'B-') bloodClass = 'Bplus';
            else if (bloodType === 'O+' || bloodType === 'O-') bloodClass = 'Oplus';
            else if (bloodType === 'AB+' || bloodType === 'AB-') bloodClass = 'ABplus';
            
            html += `
                <div class="request-item">
                    <span class="request-blood ${bloodClass}">${bloodType}</span>
                    <span class="request-patient">${escapeHtml(patientName)}</span>
                    <span class="request-status ${status.toLowerCase()}">${status}</span>
                </div>
            `;
        }
        container.innerHTML = html;
    } else {
        container.innerHTML = '<div class="empty-state">No recent requests</div>';
    }
}

// ========================================
// 8. HOSPITAL FALLBACK
// ========================================
function useFallbackHospitalData() {
    const occupancyRate = 74.6;
    document.getElementById('occupancyRate').innerText = occupancyRate + '%';
    document.getElementById('occupancyBar').style.width = occupancyRate + '%';
    document.getElementById('availableBeds').innerText = '127';
    document.getElementById('inToday').innerText = '248';
    document.getElementById('outToday').innerText = '139';
    console.log("Using fallback hospital data");
}

// ========================================
// 9. UPDATE SIDEBAR BADGES
// ========================================
async function updateAllSidebarBadges() {
    try {
        const donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1");
        if (donorsRes.ok) {
            const totalCount = donorsRes.headers.get('X-Total-Count');
            const totalDonors = totalCount ? parseInt(totalCount) : 0;
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = totalDonors;
            const footerDonorsCount = document.getElementById('footerDonorsCount');
            if (footerDonorsCount) footerDonorsCount.innerText = totalDonors;
        }

        const requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=1");
        if (requestsRes.ok) {
            const pendingRes = await fetch(REQUEST_API + "?status=Pending&page=1&pageSize=100");
            let pendingCount = 0;
            if (pendingRes.ok) {
                const pendingRequests = await pendingRes.json();
                pendingCount = Array.isArray(pendingRequests) ? pendingRequests.length : 0;
            }
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pendingCount;
            const footerPendingCount = document.getElementById('footerPendingCount');
            if (footerPendingCount) footerPendingCount.innerText = pendingCount;
        }

        const notifRes = await fetch(NOTIFICATION_API_URL + '/unread');
        if (notifRes.ok) {
            const unread = await notifRes.json();
            const unreadArray = Array.isArray(unread) ? unread : [];
            const notifBadge = document.getElementById('notifBadge');
            if (notifBadge) {
                if (unreadArray.length > 0) {
                    notifBadge.innerText = unreadArray.length;
                    notifBadge.style.display = 'inline-block';
                } else {
                    notifBadge.innerText = '0';
                    notifBadge.style.display = 'none';
                }
            }
        }
    } catch (error) {
        console.error("Error updating sidebar badges:", error);
    }
}

// ========================================
// 10. INITIALIZE REVENUE CHART
// ========================================
let revenueChart = null;

const revenueData = {
    '2023': [450000, 480000, 520000, 550000, 580000, 610000, 640000, 670000, 700000, 730000, 760000, 800000],
    '2024': [614000, 580000, 620000, 650000, 680000, 720000, 750000, 780000, 810000, 840000, 870000, 900000],
    '2025': [700000, 720000, 750000, 780000, 810000, 850000, 880000, 920000, 950000, 980000, 1020000, 1050000]
};

function initRevenueChart(year = '2024') {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;

    if (revenueChart) revenueChart.destroy();

    const data = revenueData[year];
    const total = data.reduce((a, b) => a + b, 0);
    const avg = total / 12;
    const highest = Math.max(...data);
    const firstMonth = data[0];
    const lastMonth = data[11];
    const growth = ((lastMonth - firstMonth) / firstMonth * 100).toFixed(1);

    const totalRevenueEl = document.getElementById('totalRevenue');
    const avgRevenueEl = document.getElementById('avgRevenue');
    const highestRevenueEl = document.getElementById('highestRevenue');
    const growthElement = document.getElementById('growthRevenue');

    if (totalRevenueEl) totalRevenueEl.innerText = '$' + total.toLocaleString();
    if (avgRevenueEl) avgRevenueEl.innerText = '$' + Math.floor(avg).toLocaleString();
    if (highestRevenueEl) highestRevenueEl.innerText = '$' + highest.toLocaleString();

    if (growthElement) {
        growthElement.innerHTML = (growth >= 0 ? '+' : '') + growth + '%';
        growthElement.className = growth >= 0 ? 'positive' : 'negative';
    }

    revenueChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [{
                label: 'Revenue',
                data: data,
                borderColor: '#a855f7',
                backgroundColor: 'rgba(168, 85, 247, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#fff',
                pointRadius: 5,
                pointHoverRadius: 8,
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1a0a40',
                    titleColor: '#a855f7',
                    bodyColor: '#fff',
                    callbacks: {
                        label: (context) => `$${context.raw.toLocaleString()}`
                    }
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(168, 85, 247, 0.1)' },
                    ticks: { color: '#a0a0c0', callback: (value) => `$${value.toLocaleString()}` }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0c0' }
                }
            }
        }
    });
}

// ========================================
// 11. THEME TOGGLE
// ========================================
function initThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
        toggle.addEventListener('click', () => {
            document.body.classList.toggle('light-theme');
            const icon = toggle.querySelector('i');
            if (document.body.classList.contains('light-theme')) {
                icon.className = 'fa-solid fa-sun';
            } else {
                icon.className = 'fa-solid fa-moon';
            }
        });
    }
}

// ========================================
// 12. NOTIFICATIONS PANEL
// ========================================
function initNotifications() {
    const bell = document.getElementById('notificationBell');
    if (bell) {
        bell.addEventListener('click', () => {
            window.location.href = 'notifications.html';
        });
    }
}

// ========================================
// 13. FETCH USER DATA
// ========================================
async function loadUserData() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            loadUserFromLocalStorage();
            return;
        }

        const response = await fetch(USER_API, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const userData = await response.json();
            updateUserUI(userData);
            localStorage.setItem('user', JSON.stringify(userData));
        } else {
            loadUserFromLocalStorage();
        }
    } catch (error) {
        console.error("Error loading user data:", error);
        loadUserFromLocalStorage();
    }
}

function loadUserFromLocalStorage() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);
            updateUserUI(userData);
        } catch (e) {
            setDefaultUserUI();
        }
    } else {
        setDefaultUserUI();
    }
}

function setDefaultUserUI() {
    const userNameSpan = document.getElementById('userName');
    const userEmailSpan = document.getElementById('userEmail');
    const avatar = document.querySelector('.avatar');

    if (userNameSpan) userNameSpan.innerText = "Admin";
    if (userEmailSpan) userEmailSpan.innerText = "admin@bbms.com";
    if (avatar) {
        avatar.style.backgroundImage = '';
        avatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
        avatar.innerText = "A";
    }
}

function updateUserUI(userData) {
    const userNameSpan = document.getElementById('userName');
    if (userNameSpan) userNameSpan.innerText = userData.name || userData.fullName || "Admin";
    const userEmailSpan = document.getElementById('userEmail');
    if (userEmailSpan) userEmailSpan.innerText = userData.email || "admin@bbms.com";
    
    const savedAvatar = localStorage.getItem('avatar');
    const avatar = document.querySelector('.avatar');
    if (avatar) {
        if (savedAvatar && savedAvatar !== 'null') {
            avatar.style.backgroundImage = 'url(' + savedAvatar + ')';
            avatar.style.backgroundSize = 'cover';
            avatar.style.backgroundPosition = 'center';
            avatar.style.backgroundColor = 'transparent';
            avatar.innerText = '';
        } else {
            const name = userData.name || "A";
            avatar.style.backgroundImage = '';
            avatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
            avatar.innerText = name.charAt(0).toUpperCase();
        }
    }
}

// ========================================
// 14. YEAR SELECTOR
// ========================================
function initYearSelector() {
    const yearSelect = document.getElementById('yearSelect');
    if (yearSelect) {
        yearSelect.addEventListener('change', (e) => {
            initRevenueChart(e.target.value);
        });
    }
}

// ========================================
// 15. LOAD RECENT ACTIVITIES
// ========================================
function loadRecentActivities() {
    const container = document.getElementById('recentActivities');
    if (!container) return;

    try {
        const saved = localStorage.getItem('bbms_activities');
        let activities = [];

        if (saved) {
            activities = JSON.parse(saved);
        } else {
            const user = JSON.parse(localStorage.getItem('user') || '{"name":"Admin"}');
            activities = [
                { id: 1, userName: user.name, action: "LOGIN", timestamp: new Date().toISOString() },
                { id: 2, userName: user.name, action: "PAGE_VIEW", timestamp: new Date(Date.now() - 3600000).toISOString() }
            ];
            localStorage.setItem('bbms_activities', JSON.stringify(activities));
        }

        const recent = activities.slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = '<div class="empty-state">No recent activities</div>';
            return;
        }

        let html = '';
        for (let i = 0; i < recent.length; i++) {
            const a = recent[i];
            let iconClass = 'PAGE_VIEW';
            let icon = 'fa-eye';
            if (a.action === 'CREATE') { iconClass = 'CREATE'; icon = 'fa-plus-circle'; }
            else if (a.action === 'LOGIN') { iconClass = 'LOGIN'; icon = 'fa-sign-in-alt'; }

            html += `
                <div class="activity-timeline-item">
                    <div class="activity-timeline-icon ${iconClass}">
                        <i class="fa-solid ${icon}"></i>
                    </div>
                    <div class="activity-timeline-content">
                        <div class="activity-timeline-title">
                            <span class="activity-timeline-user">${escapeHtml(a.userName)}</span> ${a.action}
                        </div>
                        <div class="activity-timeline-time">
                            <i class="fa-regular fa-clock"></i> ${formatTimeAgo(a.timestamp)}
                        </div>
                    </div>
                </div>
            `;
        }
        container.innerHTML = html;

    } catch (error) {
        console.error("Error loading activities:", error);
        container.innerHTML = '<div class="empty-state">Unable to load activities</div>';
    }
}

function formatTimeAgo(dateString) {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// 16. LOGOUT
// ========================================
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("avatar");
    localStorage.removeItem("lastLogin");
    window.location.href = "index.html";
}

// ========================================
// 17. LOAD DASHBOARD (MAIN FUNCTION)
// ========================================
async function loadDashboard() {
    console.log("========================================");
    console.log("🚀 Loading Dashboard...");
    console.log("========================================");

    updateDate();
    initThemeToggle();
    initNotifications();
    initYearSelector();

    await loadUserData();
    await loadDashboardData();  // جلب البيانات الرئيسية بالتوازي
    await loadBloodStock();      // جلب المخزون
    await loadRecentRequests();  // جلب آخر الطلبات

    initRevenueChart();
    loadRecentActivities();
    await loadAvatarForDashboard();
    await updateAllSidebarBadges();

    // تحديث دوري كل 30 ثانية
    setInterval(async () => {
        await updateAllSidebarBadges();
    }, 30000);

    console.log("========================================");
    console.log("✅ Dashboard loaded successfully");
    console.log("========================================");

    setTimeout(() => {
        showToast("Welcome to Dashboard", false);
    }, 500);
}

// ========================================
// INITIALIZE ON PAGE LOAD
// ========================================
document.addEventListener('DOMContentLoaded', loadDashboard);