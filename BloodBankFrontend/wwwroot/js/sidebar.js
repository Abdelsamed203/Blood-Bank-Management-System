// ========================================
// SIDEBAR MANAGER - REAL TIME DATA FROM API
// ========================================

const SIDEBAR_API = {
    donors: "https://localhost:7074/api/Donor",
    requests: "https://localhost:7074/api/Request",
    notifications: "https://localhost:7074/api/Notification"
};

// جلب التوكن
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

// ========================================
// جلب عدد المتبرعين (من الـ Header)
// ========================================
async function fetchRealDonorsCount() {
    try {
        const response = await fetch(SIDEBAR_API.donors + "?page=1&pageSize=1", {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            const totalCount = response.headers.get('X-Total-Count');
            if (totalCount) {
                return parseInt(totalCount);
            }
        }

        // لو مش موجود، نجيب كل البيانات ونحسب العدد
        const allResponse = await fetch(SIDEBAR_API.donors + "?page=1&pageSize=1000", {
            method: 'GET',
            headers: authHeaders()
        });
        if (allResponse.ok) {
            const donors = await allResponse.json();
            return donors.length;
        }

        const cached = localStorage.getItem('cachedDonorsCount');
        return cached ? parseInt(cached) : 0;
    } catch (error) {
        console.error("Error fetching donors count:", error);
        const cached = localStorage.getItem('cachedDonorsCount');
        return cached ? parseInt(cached) : 0;
    }
}

// ========================================
// جلب عدد الطلبات (طريقة مضمونة)
// ========================================
async function fetchRealRequestsCount() {
    try {
        // جلب أول صفحة بعدد كبير عشان نجيب كل البيانات
        const response = await fetch(SIDEBAR_API.requests + "?page=1&pageSize=200", {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            const requests = await response.json();
            const totalRequests = requests.length;
            console.log(`📊 Real requests count: ${totalRequests}`);
            return totalRequests;
        }

        // لو فشل، نجيب من localStorage
        const cached = localStorage.getItem('cachedRequestsCount');
        return cached ? parseInt(cached) : 0;
    } catch (error) {
        console.error("Error fetching requests count:", error);
        const cached = localStorage.getItem('cachedRequestsCount');
        return cached ? parseInt(cached) : 0;
    }
}

// ========================================
// جلب عدد الإشعارات
// ========================================
async function fetchRealNotificationsCount() {
    try {
        const response = await fetch(SIDEBAR_API.notifications + '/unread', {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            const unread = await response.json();
            return unread.length;
        }

        const cached = localStorage.getItem('cachedNotificationsCount');
        return cached ? parseInt(cached) : 0;
    } catch (error) {
        console.error("Error fetching notifications:", error);
        const cached = localStorage.getItem('cachedNotificationsCount');
        return cached ? parseInt(cached) : 0;
    }
}

// ========================================
// تحديث الشريط الجانبي
// ========================================
async function updateSidebarBadges() {
    console.log("🔄 Updating sidebar badges...");

    try {
        const [donorsCount, requestsCount, notificationsCount] = await Promise.all([
            fetchRealDonorsCount(),
            fetchRealRequestsCount(),
            fetchRealNotificationsCount()
        ]);

        console.log(`📊 Counts - Donors: ${donorsCount}, Requests: ${requestsCount}, Notifications: ${notificationsCount}`);

        const donorsBadge = document.getElementById('donorsBadge');
        if (donorsBadge) {
            donorsBadge.innerText = donorsCount;
        }

        const requestsBadge = document.getElementById('requestsBadge');
        if (requestsBadge) {
            requestsBadge.innerText = requestsCount;
        }

        const notifBadge = document.getElementById('notifBadge');
        if (notifBadge) {
            if (notificationsCount > 0) {
                notifBadge.innerText = notificationsCount;
                notifBadge.style.display = 'inline-block';
            } else {
                notifBadge.innerText = '0';
                notifBadge.style.display = 'none';
            }
        }

        localStorage.setItem('cachedDonorsCount', donorsCount);
        localStorage.setItem('cachedRequestsCount', requestsCount);
        localStorage.setItem('cachedNotificationsCount', notificationsCount);

    } catch (error) {
        console.error("Error updating badges:", error);

        const donorsCount = localStorage.getItem('cachedDonorsCount') || '0';
        const requestsCount = localStorage.getItem('cachedRequestsCount') || '0';
        const notificationsCount = localStorage.getItem('cachedNotificationsCount') || '0';

        const donorsBadge = document.getElementById('donorsBadge');
        if (donorsBadge) donorsBadge.innerText = donorsCount;

        const requestsBadge = document.getElementById('requestsBadge');
        if (requestsBadge) requestsBadge.innerText = requestsCount;

        const notifBadge = document.getElementById('notifBadge');
        if (notifBadge) {
            if (parseInt(notificationsCount) > 0) {
                notifBadge.innerText = notificationsCount;
                notifBadge.style.display = 'inline-block';
            } else {
                notifBadge.innerText = '0';
                notifBadge.style.display = 'none';
            }
        }
    }
}

// ========================================
// تحميل بيانات المستخدم
// ========================================
function loadSidebarUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);

            const userNameSpan = document.getElementById('userName');
            const userEmailSpan = document.getElementById('userEmail');
            const userAvatar = document.getElementById('userAvatar');

            if (userNameSpan) userNameSpan.innerText = userData.name || "Admin";
            if (userEmailSpan) userEmailSpan.innerText = userData.email || "admin@bbms.com";

            const savedAvatar = localStorage.getItem('avatar');
            if (userAvatar) {
                if (savedAvatar && savedAvatar !== 'null') {
                    userAvatar.style.backgroundImage = `url(${savedAvatar})`;
                    userAvatar.style.backgroundSize = 'cover';
                    userAvatar.style.backgroundPosition = 'center';
                    userAvatar.style.backgroundColor = 'transparent';
                    userAvatar.innerText = '';
                } else {
                    const name = userData.name || "A";
                    userAvatar.style.backgroundImage = '';
                    userAvatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
                    userAvatar.innerText = name.charAt(0).toUpperCase();
                }
            }

            addRoleBadgeToSidebar(userData.role);

        } catch (e) {
            console.error("Error loading user data:", e);
        }
    }
}

// ========================================
// إضافة أيقونة الصلاحية
// ========================================
function addRoleBadgeToSidebar(role) {
    const userInfoSide = document.querySelector('.user-info-side');
    if (!userInfoSide) return;

    const oldBadge = document.querySelector('.role-badge-sidebar');
    if (oldBadge) oldBadge.remove();

    const roleBadge = document.createElement('div');
    roleBadge.className = 'role-badge-sidebar';

    let icon = 'fa-eye';
    let color = '#3b82f6';
    let text = 'Staff';

    if (role === 'Admin') {
        icon = 'fa-crown';
        color = '#fbbf24';
        text = 'Admin';
    } else if (role === 'Doctor') {
        icon = 'fa-stethoscope';
        color = '#22c55e';
        text = 'Doctor';
    } else if (role === 'Staff') {
        icon = 'fa-eye';
        color = '#3b82f6';
        text = 'Staff';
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

// ========================================
// تحديث تلقائي
// ========================================
let sidebarRefreshInterval = null;

function startSidebarAutoRefresh() {
    if (sidebarRefreshInterval) clearInterval(sidebarRefreshInterval);
    updateSidebarBadges();
    sidebarRefreshInterval = setInterval(() => {
        updateSidebarBadges();
    }, 10000);
}

// ========================================
// تهيئة زر التبديل
// ========================================
function initSidebarToggle() {
    const toggleBtn = document.getElementById('toggleSidebar');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('overlay');

    if (toggleBtn && sidebar) {
        if (localStorage.getItem('sidebar') === 'closed') {
            sidebar.classList.add('closed');
            if (overlay) overlay.classList.add('active');
        }

        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('closed');
            if (overlay) overlay.classList.toggle('active');
            localStorage.setItem('sidebar', sidebar.classList.contains('closed') ? 'closed' : 'open');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', () => {
            const sidebar = document.querySelector('.sidebar');
            if (sidebar) sidebar.classList.add('closed');
            overlay.classList.remove('active');
            localStorage.setItem('sidebar', 'closed');
        });
    }
}

// ========================================
// التهيئة الرئيسية
// ========================================
async function initSidebar() {
    console.log("🚀 Initializing sidebar...");
    loadSidebarUserData();
    await updateSidebarBadges();
    startSidebarAutoRefresh();
    initSidebarToggle();
}

window.initSidebar = initSidebar;
window.updateSidebarBadges = updateSidebarBadges;