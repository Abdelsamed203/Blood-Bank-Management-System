// ========================================
// SETTINGS PAGE SCRIPT - WITH ROLE PERMISSIONS
// ========================================

const USER_API = "https://localhost:7074/api/Auth/current";
const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";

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

function applySettingsPermissions() {
    const userRole = getUserRole();
    console.log("🔐 Settings page - User role:", userRole);

    // بعض الإعدادات متاحة فقط لـ Admin
    if (!isAdmin()) {
        // إخفاء أقسام متقدمة (مثل إدارة المستخدمين، النسخ الاحتياطي)
        const advancedSections = document.querySelectorAll('.advanced-settings, .backup-section, .user-management');
        advancedSections.forEach(section => {
            if (section) section.style.display = 'none';
        });

        // تعطيل بعض الخيارات
        const clearCacheBtn = document.querySelector('[onclick*="clearCache"]');
        if (clearCacheBtn) clearCacheBtn.style.display = 'none';

        const exportDataBtn = document.querySelector('[onclick*="exportData"]');
        if (exportDataBtn) exportDataBtn.style.display = 'none';
    }

    // إضافة أيقونة الصلاحية
    addRoleBadge();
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
    var token = getToken();
    return {
        'Authorization': token ? 'Bearer ' + token : '',
        'Content-Type': 'application/json'
    };
}

function showToast(message, isError) {
    var existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<i class="fa-solid ' + (isError ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + message;
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 3000);
}

// ========================================
// UPDATE SIDEBAR BADGES
// ========================================

async function updateSidebarBadges() {
    try {
        // جلب عدد المتبرعين الحقيقي
        var donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1", {
            method: 'GET',
            headers: authHeaders()
        });
        if (donorsRes.ok) {
            var totalCount = donorsRes.headers.get('X-Total-Count');
            var totalDonors = totalCount ? parseInt(totalCount) : 0;
            var donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = totalDonors;
            console.log(`✅ Donors badge updated: ${totalDonors}`);
        }

        // جلب عدد الطلبات المعلقة
        var requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=200", {
            method: 'GET',
            headers: authHeaders()
        });
        if (requestsRes.ok) {
            var requests = await requestsRes.json();
            var pending = requests.filter(r => r.status === "Pending" || r.status === "pending").length;
            var requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
            console.log(`✅ Requests badge updated: ${pending} pending`);
        }

        // جلب عدد الإشعارات غير المقروءة
        var notifRes = await fetch(NOTIFICATION_API + '/unread', {
            method: 'GET',
            headers: authHeaders()
        });
        if (notifRes.ok) {
            var unread = await notifRes.json();
            var notifBadge = document.getElementById('notifBadge');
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
// LOAD USER DATA
// ========================================

function loadUserData() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);
            var savedAvatar = localStorage.getItem('avatar');

            document.getElementById('userName').innerText = user.name || 'Admin';
            document.getElementById('userEmail').innerText = user.email || 'admin@bbms.com';

            var userAvatar = document.getElementById('userAvatar');
            if (userAvatar) {
                if (savedAvatar && savedAvatar !== 'null') {
                    userAvatar.style.backgroundImage = `url(${savedAvatar})`;
                    userAvatar.style.backgroundSize = 'cover';
                    userAvatar.style.backgroundPosition = 'center';
                    userAvatar.style.backgroundColor = 'transparent';
                    userAvatar.innerText = '';
                } else {
                    userAvatar.style.backgroundImage = '';
                    userAvatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
                    userAvatar.innerText = (user.name || 'A').charAt(0).toUpperCase();
                }
            }

            // Load settings form
            var settingsName = document.getElementById('settingsName');
            var settingsEmail = document.getElementById('settingsEmail');
            var settingsRole = document.getElementById('settingsRole');
            var settingsMemberSince = document.getElementById('settingsMemberSince');

            if (settingsName) settingsName.value = user.name || '';
            if (settingsEmail) settingsEmail.value = user.email || '';
            if (settingsRole) settingsRole.value = user.role || 'Staff';
            if (settingsMemberSince) settingsMemberSince.value = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A';

            // إظهار رسالة توضيحية عن الصلاحية
            var roleNote = document.getElementById('roleNote');
            if (roleNote) {
                if (user.role === 'Admin') {
                    roleNote.innerHTML = '<i class="fa-solid fa-crown"></i> You have full administrative access.';
                    roleNote.style.color = '#fbbf24';
                } else if (user.role === 'Doctor') {
                    roleNote.innerHTML = '<i class="fa-solid fa-stethoscope"></i> You can approve/process blood requests.';
                    roleNote.style.color = '#22c55e';
                } else {
                    roleNote.innerHTML = '<i class="fa-solid fa-eye"></i> You have view-only access. Contact administrator for more permissions.';
                    roleNote.style.color = '#3b82f6';
                }
            }
        } catch (e) {
            console.error("Error loading user data:", e);
        }
    }
}

// ========================================
// TAB SWITCHING
// ========================================

function initTabs() {
    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].addEventListener('click', function () {
            var tabId = this.getAttribute('data-tab');

            var allTabs = document.querySelectorAll('.tab-btn');
            for (var j = 0; j < allTabs.length; j++) {
                allTabs[j].classList.remove('active');
            }
            var allContents = document.querySelectorAll('.tab-content');
            for (var j = 0; j < allContents.length; j++) {
                allContents[j].classList.remove('active');
            }

            this.classList.add('active');
            var activeContent = document.getElementById(tabId + 'Tab');
            if (activeContent) activeContent.classList.add('active');

            // Clear password fields when switching to password tab
            if (tabId === 'password') {
                clearPasswordFields();
            }
        });
    }
}

// ========================================
// CLEAR PASSWORD FIELDS
// ========================================

function clearPasswordFields() {
    var currentPwd = document.getElementById('currentPwd');
    var newPwd = document.getElementById('newPwd');
    var confirmPwd = document.getElementById('confirmPwd');

    if (currentPwd) currentPwd.value = '';
    if (newPwd) newPwd.value = '';
    if (confirmPwd) confirmPwd.value = '';
}

// ========================================
// PROFILE SETTINGS
// ========================================

async function updateProfileSettings() {
    var newName = document.getElementById('settingsName').value;
    var newEmail = document.getElementById('settingsEmail').value;

    if (!newName && !newEmail) {
        showToast("No changes to save", true);
        return;
    }

    var token = getToken();
    if (!token) {
        showToast("Please login again", true);
        window.location.href = 'index.html';
        return;
    }

    try {
        var response = await fetch('https://localhost:7074/api/Auth/profile', {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({ name: newName, email: newEmail })
        });

        console.log("Profile update response status:", response.status);

        var result = await response.json();
        console.log("Profile update response:", result);

        if (response.ok) {
            var user = {
                id: result.id,
                name: result.name || newName,
                email: result.email || newEmail,
                role: result.role || 'Staff',
                createdAt: result.createdAt
            };
            localStorage.setItem('user', JSON.stringify(user));
            loadUserData();
            updateSidebarBadges();
            showToast("Profile updated successfully", false);
        } else {
            showToast(result.message || "Failed to update profile", true);
        }
    } catch (error) {
        console.error("Error updating profile:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// CHANGE PASSWORD
// ========================================

async function changePasswordSettings() {
    var currentPwd = document.getElementById('currentPwd').value;
    var newPwd = document.getElementById('newPwd').value;
    var confirmPwd = document.getElementById('confirmPwd').value;

    if (!currentPwd || !newPwd) {
        showToast("Please fill all fields", true);
        return;
    }

    if (newPwd !== confirmPwd) {
        showToast("New passwords do not match", true);
        return;
    }

    if (newPwd.length < 6) {
        showToast("Password must be at least 6 characters", true);
        return;
    }

    var token = getToken();
    if (!token) {
        showToast("Please login again", true);
        window.location.href = 'index.html';
        return;
    }

    try {
        var response = await fetch('https://localhost:7074/api/Auth/change-password', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd })
        });

        console.log("Password change response status:", response.status);

        var result = await response.json();
        console.log("Password change response:", result);

        if (response.ok) {
            showToast("Password changed successfully", false);
            clearPasswordFields();
        } else {
            showToast(result.message || "Failed to change password", true);
        }
    } catch (error) {
        console.error("Error changing password:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// SETTINGS ACTIONS
// ========================================

function setupTwoFactor() {
    showToast("2FA setup will be available soon", false);
}

function exportData() {
    if (!isAdmin()) {
        showToast("Only Admin can export data", true);
        return;
    }
    showToast("Exporting data... This feature will be available soon", false);
}

function clearCache() {
    if (!isAdmin()) {
        showToast("Only Admin can clear cache", true);
        return;
    }
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    localStorage.removeItem('avatar');
    showToast("Cache cleared successfully", false);
    setTimeout(function () {
        window.location.reload();
    }, 1500);
}

function createBackup() {
    if (!isAdmin()) {
        showToast("Only Admin can create backups", true);
        return;
    }
    showToast("Creating backup... This feature will be available soon", false);
}

function restoreBackup() {
    if (!isAdmin()) {
        showToast("Only Admin can restore backups", true);
        return;
    }
    showToast("Restore backup... This feature will be available soon", false);
}

// ========================================
// PREFERENCES
// ========================================

function loadPreferences() {
    var darkMode = localStorage.getItem('darkMode') === 'true';
    var compactView = localStorage.getItem('compactView') === 'true';
    var language = localStorage.getItem('language') || 'en';
    var dateFormat = localStorage.getItem('dateFormat') || 'us';

    var darkModeToggle = document.getElementById('darkModeToggle');
    var compactViewToggle = document.getElementById('compactViewToggle');
    var languageSelect = document.getElementById('languageSelect');
    var dateFormatSelect = document.getElementById('dateFormatSelect');

    if (darkModeToggle) darkModeToggle.checked = darkMode;
    if (compactViewToggle) compactViewToggle.checked = compactView;
    if (languageSelect) languageSelect.value = language;
    if (dateFormatSelect) dateFormatSelect.value = dateFormat;

    if (darkModeToggle) {
        darkModeToggle.addEventListener('change', function () {
            localStorage.setItem('darkMode', this.checked);
            if (this.checked) {
                document.body.classList.add('dark-mode');
            } else {
                document.body.classList.remove('dark-mode');
            }
            showToast("Theme preference saved", false);
        });
    }

    if (compactViewToggle) {
        compactViewToggle.addEventListener('change', function () {
            localStorage.setItem('compactView', this.checked);
            showToast("View preference saved. Refresh to apply.", false);
        });
    }

    if (languageSelect) {
        languageSelect.addEventListener('change', function () {
            localStorage.setItem('language', this.value);
            showToast("Language preference saved. Refresh to apply.", false);
        });
    }

    if (dateFormatSelect) {
        dateFormatSelect.addEventListener('change', function () {
            localStorage.setItem('dateFormat', this.value);
            showToast("Date format saved", false);
        });
    }
}

// ========================================
// NOTIFICATION PREFERENCES
// ========================================

function loadNotificationPrefs() {
    var emailNotif = localStorage.getItem('emailNotif') !== 'false';
    var pushNotif = localStorage.getItem('pushNotif') !== 'false';
    var requestAlerts = localStorage.getItem('requestAlerts') !== 'false';
    var inventoryAlerts = localStorage.getItem('inventoryAlerts') !== 'false';

    var emailToggle = document.getElementById('emailNotifToggle');
    var pushToggle = document.getElementById('pushNotifToggle');
    var requestToggle = document.getElementById('requestAlertsToggle');
    var inventoryToggle = document.getElementById('inventoryAlertsToggle');

    if (emailToggle) emailToggle.checked = emailNotif;
    if (pushToggle) pushToggle.checked = pushNotif;
    if (requestToggle) requestToggle.checked = requestAlerts;
    if (inventoryToggle) inventoryToggle.checked = inventoryAlerts;

    var toggles = [emailToggle, pushToggle, requestToggle, inventoryToggle];
    for (var i = 0; i < toggles.length; i++) {
        if (toggles[i]) {
            toggles[i].addEventListener('change', function () {
                localStorage.setItem(this.id, this.checked);
                showToast("Notification preference saved", false);
            });
        }
    }
}

// ========================================
// LOGOUT
// ========================================

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    localStorage.removeItem('avatar');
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

document.addEventListener('DOMContentLoaded', function () {
    console.log("Settings page loaded");
    loadUserData();
    updateSidebarBadges();
    initTabs();
    loadPreferences();
    loadNotificationPrefs();
    clearPasswordFields();
    applySettingsPermissions();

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