// ========================================
// PROFILE PAGE SCRIPT - WITH ROLE PERMISSIONS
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

function canEditProfile() {
    // جميع المستخدمين يقدرون يعدلوا بروفايلهم الخاص
    return true;
}

function canChangePassword() {
    // جميع المستخدمين يقدرون يغيروا كلمة المرور
    return true;
}

function canUploadAvatar() {
    // جميع المستخدمين يقدرون يرفعوا صورة
    return true;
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

function applyProfilePermissions() {
    const userRole = getUserRole();
    console.log("🔐 Profile page - User role:", userRole);

    // إضافة أيقونة الصلاحية
    addRoleBadge();

    // إضافة رسالة توضيحية عن الصلاحية في صفحة البروفايل
    addRoleInfoMessage();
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

function addRoleInfoMessage() {
    const userRole = getUserRole();
    const profileHeader = document.querySelector('.profile-header');
    if (profileHeader && !document.querySelector('.role-info-message')) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'role-info-message';

        let icon = 'fa-info-circle';
        let message = '';

        if (userRole === 'Admin') {
            message = 'You have full administrative access. You can manage all system settings, users, and data.';
        } else if (userRole === 'Doctor') {
            message = 'You can approve and process blood requests. For other administrative tasks, please contact an administrator.';
        } else {
            message = 'You have view-only access. To make changes or access additional features, please contact an administrator.';
        }

        msgDiv.innerHTML = `<i class="fa-solid ${icon}"></i> ${message}`;
        msgDiv.style.cssText = `
            background: rgba(168, 85, 247, 0.1);
            border: 1px solid rgba(168, 85, 247, 0.3);
            border-radius: 12px;
            padding: 12px 16px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 13px;
            color: #a855f7;
        `;
        profileHeader.parentNode.insertBefore(msgDiv, profileHeader.nextSibling);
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

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    var date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatDateTime(dateString) {
    if (!dateString) return 'Not available';
    var date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatTimeAgo(dateString) {
    if (!dateString) return 'Not available';
    var date = new Date(dateString);
    var now = new Date();
    var diff = now - date;
    var minutes = Math.floor(diff / 60000);
    var hours = Math.floor(diff / 3600000);
    var days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return minutes + ' minute' + (minutes > 1 ? 's' : '') + ' ago';
    if (hours < 24) return hours + ' hour' + (hours > 1 ? 's' : '') + ' ago';
    return days + ' day' + (days > 1 ? 's' : '') + ' ago';
}

function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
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
// AVATAR FUNCTIONS (WITH DATABASE)
// ========================================

async function uploadAvatar() {
    if (!canUploadAvatar()) {
        showToast("You don't have permission to upload avatar", true);
        return;
    }

    var fileInput = document.getElementById('avatarUpload');
    if (!fileInput) {
        console.error("File input not found");
        return;
    }

    var file = fileInput.files[0];

    if (!file) {
        showToast("Please select an image first", true);
        return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
        showToast("Please select an image file (PNG, JPG, JPEG)", true);
        return;
    }

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
        showToast("File size must be less than 2MB", true);
        return;
    }

    showToast("Uploading image...", false);

    // Convert to Base64
    var reader = new FileReader();
    reader.onload = async function (e) {
        var base64Image = e.target.result;

        try {
            var response = await fetch('https://localhost:7074/api/Auth/upload-avatar', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ avatarBase64: base64Image })
            });

            if (response.ok) {
                var result = await response.json();

                // Save to localStorage for quick access
                localStorage.setItem('avatar', base64Image);

                // Update all avatar elements
                updateAvatarElements(base64Image);

                showToast("Profile picture saved successfully", false);
            } else {
                showToast("Failed to upload image", true);
            }
        } catch (error) {
            console.error("Error uploading avatar:", error);
            showToast("Connection error", true);
        }
    };

    reader.onerror = function () {
        showToast("Failed to read image file", true);
    };

    reader.readAsDataURL(file);

    // Clear file input
    fileInput.value = '';
}

async function removeAvatar() {
    if (!canUploadAvatar()) {
        showToast("You don't have permission to remove avatar", true);
        return;
    }

    if (!confirm("Are you sure you want to remove your profile picture?")) return;

    showToast("Removing profile picture...", false);

    try {
        var response = await fetch('https://localhost:7074/api/Auth/upload-avatar', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ avatarBase64: null })
        });

        if (response.ok) {
            localStorage.removeItem('avatar');
            updateAvatarElements(null);
            showToast("Profile picture removed successfully", false);

            // Reload profile to get default letter
            await loadProfile();
        } else {
            showToast("Failed to remove profile picture", true);
        }
    } catch (error) {
        console.error("Error removing avatar:", error);
        showToast("Connection error", true);
    }
}

async function loadAvatarFromDatabase() {
    try {
        var response = await fetch('https://localhost:7074/api/Auth/get-avatar', {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            var result = await response.json();
            if (result.avatarUrl && result.avatarUrl !== 'null' && result.avatarUrl !== 'undefined') {
                localStorage.setItem('avatar', result.avatarUrl);
                updateAvatarElements(result.avatarUrl);
                return true;
            } else {
                // No avatar in database
                var savedAvatar = localStorage.getItem('avatar');
                if (savedAvatar && savedAvatar !== 'null' && savedAvatar !== 'undefined') {
                    updateAvatarElements(savedAvatar);
                } else {
                    updateAvatarElements(null);
                }
                return false;
            }
        }
    } catch (error) {
        console.error("Error loading avatar from database:", error);
        // Fallback to localStorage
        var savedAvatar = localStorage.getItem('avatar');
        if (savedAvatar && savedAvatar !== 'null' && savedAvatar !== 'undefined') {
            updateAvatarElements(savedAvatar);
        }
        return false;
    }
    return false;
}

function updateAvatarElements(avatarUrl) {
    var userAvatar = document.getElementById('userAvatar');
    var profileAvatar = document.getElementById('profileAvatarLarge');

    if (avatarUrl && avatarUrl !== 'null' && avatarUrl !== 'undefined' && avatarUrl !== '') {
        // Show image avatar
        if (userAvatar) {
            userAvatar.style.backgroundImage = 'url(' + avatarUrl + ')';
            userAvatar.style.backgroundSize = 'cover';
            userAvatar.style.backgroundPosition = 'center';
            userAvatar.style.backgroundColor = 'transparent';
            userAvatar.innerText = '';
        }
        if (profileAvatar) {
            profileAvatar.style.backgroundImage = 'url(' + avatarUrl + ')';
            profileAvatar.style.backgroundSize = 'cover';
            profileAvatar.style.backgroundPosition = 'center';
            profileAvatar.style.backgroundColor = 'transparent';
            profileAvatar.innerText = '';
        }
    } else {
        // Show default letter avatar
        var savedUser = localStorage.getItem('user');
        var userName = 'A';
        if (savedUser) {
            try {
                var user = JSON.parse(savedUser);
                userName = user.name || user.fullName || 'A';
            } catch (e) { }
        }
        var firstLetter = userName.charAt(0).toUpperCase();

        if (userAvatar) {
            userAvatar.style.backgroundImage = '';
            userAvatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
            userAvatar.innerText = firstLetter;
        }
        if (profileAvatar) {
            profileAvatar.style.backgroundImage = '';
            profileAvatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
            profileAvatar.innerText = firstLetter;
        }
    }
}

// ========================================
// LOAD PROFILE FROM LOCALSTORAGE
// ========================================

function loadProfileFromLocalStorage() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);
            console.log("User from localStorage:", user);

            var profileName = document.getElementById('profileName');
            var profileEmail = document.getElementById('profileEmail');
            var profileRole = document.getElementById('profileRole');
            var profileCreatedAt = document.getElementById('profileCreatedAt');
            var memberSince = document.getElementById('memberSince');
            var userName = document.getElementById('userName');
            var userEmail = document.getElementById('userEmail');
            var userAvatar = document.getElementById('userAvatar');
            var profileAvatar = document.getElementById('profileAvatarLarge');
            var userRole = document.getElementById('userRole');

            if (profileName) profileName.innerText = user.name || user.fullName || 'Admin';
            if (profileEmail) profileEmail.innerText = user.email || 'admin@bbms.com';
            if (profileRole) profileRole.innerText = user.role || 'Staff';
            if (profileCreatedAt) profileCreatedAt.innerText = formatDate(user.createdAt) || 'N/A';
            if (memberSince) memberSince.innerText = formatDate(user.createdAt) || 'N/A';
            if (userName) userName.innerText = user.name || user.fullName || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';
            if (userRole) userRole.innerText = user.role || 'Staff';

            return true;
        } catch (e) {
            console.error("Error parsing user data:", e);
        }
    }
    return false;
}

// ========================================
// LOAD PROFILE FROM API
// ========================================

async function loadProfile() {
    console.log("Loading profile...");

    loadProfileFromLocalStorage();

    try {
        var token = getToken();
        if (!token) {
            window.location.href = 'index.html';
            return;
        }

        var response = await fetch(USER_API, {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            var user = await response.json();
            console.log("Profile data from API:", user);

            var profileName = document.getElementById('profileName');
            var profileEmail = document.getElementById('profileEmail');
            var profileRole = document.getElementById('profileRole');
            var profileCreatedAt = document.getElementById('profileCreatedAt');
            var memberSince = document.getElementById('memberSince');
            var userName = document.getElementById('userName');
            var userEmail = document.getElementById('userEmail');
            var userRole = document.getElementById('userRole');
            var lastLoginEl = document.getElementById('lastLogin');
            var lastLoginInfoEl = document.getElementById('profileLastLogin');

            if (profileName) profileName.innerText = user.name || user.fullName || 'Admin';
            if (profileEmail) profileEmail.innerText = user.email || 'admin@bbms.com';
            if (profileRole) profileRole.innerText = user.role || 'Staff';
            if (profileCreatedAt) profileCreatedAt.innerText = formatDate(user.createdAt);
            if (memberSince) memberSince.innerText = formatDate(user.createdAt);
            if (userName) userName.innerText = user.name || user.fullName || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';
            if (userRole) userRole.innerText = user.role || 'Staff';

            // Update last login
            if (user.lastLoginAt) {
                var lastLoginFormatted = formatDateTime(user.lastLoginAt);
                var lastLoginAgo = formatTimeAgo(user.lastLoginAt);
                if (lastLoginEl) lastLoginEl.innerText = lastLoginAgo;
                if (lastLoginInfoEl) lastLoginInfoEl.innerText = lastLoginFormatted;
                localStorage.setItem('lastLogin', user.lastLoginAt);
            } else {
                if (lastLoginEl) lastLoginEl.innerText = 'First login';
                if (lastLoginInfoEl) lastLoginInfoEl.innerText = 'First login ever';
            }

            // Save to localStorage
            localStorage.setItem('user', JSON.stringify(user));

            // Load avatar from database
            await loadAvatarFromDatabase();

        } else if (response.status === 401) {
            window.location.href = 'index.html';
            return;
        } else {
            console.log("API failed, using localStorage data");
            await loadAvatarFromDatabase();
        }
    } catch (error) {
        console.error("Error loading profile:", error);
        await loadAvatarFromDatabase();
    }

    await loadUserStats();
    await loadRecentActivity();
    await updateSidebarBadges();
}

// ========================================
// LOAD USER STATS
// ========================================

async function loadUserStats() {
    try {
        var donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1", {
            method: 'GET',
            headers: authHeaders()
        });
        if (donorsRes.ok) {
            var totalCount = donorsRes.headers.get('X-Total-Count');
            var totalDonors = totalCount ? parseInt(totalCount) : 0;

            // حساب إجمالي التبرعات
            var donorsFullRes = await fetch(DONOR_API + "?page=1&pageSize=200", {
                method: 'GET',
                headers: authHeaders()
            });
            var totalDonations = 0;
            if (donorsFullRes.ok) {
                var donors = await donorsFullRes.json();
                totalDonations = donors.reduce((sum, d) => sum + (d.donationsCount || 0), 0);
            }

            var totalDonationsEl = document.getElementById('totalDonations');
            if (totalDonationsEl) totalDonationsEl.innerText = totalDonations;
        }

        var requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=1", {
            method: 'GET',
            headers: authHeaders()
        });
        if (requestsRes.ok) {
            var totalCount = requestsRes.headers.get('X-Total-Count');
            var totalRequests = totalCount ? parseInt(totalCount) : 0;
            var totalRequestsEl = document.getElementById('totalRequests');
            if (totalRequestsEl) totalRequestsEl.innerText = totalRequests;
        }

        var savedUser = localStorage.getItem('user');
        if (savedUser) {
            var user = JSON.parse(savedUser);
            var memberDate = user.createdAt || new Date().toISOString();
            var memberSinceEl = document.getElementById('memberSince');
            if (memberSinceEl) memberSinceEl.innerText = formatDate(memberDate);
        }

    } catch (error) {
        console.error("Error loading stats:", error);
        var totalDonationsEl = document.getElementById('totalDonations');
        var totalRequestsEl = document.getElementById('totalRequests');
        if (totalDonationsEl) totalDonationsEl.innerText = '0';
        if (totalRequestsEl) totalRequestsEl.innerText = '0';
    }
}

// ========================================
// LOAD RECENT ACTIVITY
// ========================================

async function loadRecentActivity() {
    var activityList = document.getElementById('activityList');
    if (!activityList) return;

    try {
        var notifRes = await fetch(NOTIFICATION_API, { headers: authHeaders() });
        if (notifRes.ok) {
            var notifications = await notifRes.json();
            var recent = notifications.slice(0, 5);

            if (recent.length === 0) {
                activityList.innerHTML = '<div class="loading-state"><p>No recent activity</p></div>';
                return;
            }

            var html = '';
            for (var i = 0; i < recent.length; i++) {
                var n = recent[i];
                var iconClass = n.type === 'success' ? 'success' : (n.type === 'warning' ? 'warning' : 'info');
                var icon = n.type === 'success' ? 'fa-circle-check' : (n.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info');

                html = html + `
                    <div class="activity-item">
                        <div class="activity-icon ${iconClass}">
                            <i class="fa-solid ${icon}"></i>
                        </div>
                        <div class="activity-content">
                            <div class="activity-title">${escapeHtml(n.title)}</div>
                            <div class="activity-time">${formatTimeAgo(n.createdAt)}</div>
                        </div>
                    </div>
                `;
            }
            activityList.innerHTML = html;
        } else {
            activityList.innerHTML = '<div class="loading-state"><p>No recent activity</p></div>';
        }
    } catch (error) {
        console.error("Error loading activity:", error);
        activityList.innerHTML = '<div class="loading-state"><p>Unable to load activity</p></div>';
    }
}

// ========================================
// EDIT PROFILE
// ========================================

function openEditModal() {
    var nameEl = document.getElementById('profileName');
    var emailEl = document.getElementById('profileEmail');
    var editName = document.getElementById('editName');
    var editEmail = document.getElementById('editEmail');
    var editModal = document.getElementById('editModal');

    var name = nameEl ? nameEl.innerText : '';
    var email = emailEl ? emailEl.innerText : '';

    if (editName) editName.value = (name !== '-' && name !== 'Loading...') ? name : '';
    if (editEmail) editEmail.value = (email !== '-' && email !== 'Loading...') ? email : '';
    if (editModal) editModal.classList.add('show');
}

function closeEditModal() {
    var editModal = document.getElementById('editModal');
    if (editModal) editModal.classList.remove('show');
}

async function updateProfile() {
    var editName = document.getElementById('editName');
    var editEmail = document.getElementById('editEmail');

    var newName = editName ? editName.value : '';
    var newEmail = editEmail ? editEmail.value : '';

    if (!newName && !newEmail) {
        showToast("No changes to save", true);
        return;
    }

    try {
        var response = await fetch('https://localhost:7074/api/Auth/profile', {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({ name: newName, email: newEmail })
        });

        if (response.ok) {
            var result = await response.json();
            localStorage.setItem('user', JSON.stringify(result));
            closeEditModal();
            await loadProfile();
            updateSidebarBadges();
            showToast("Profile updated successfully", false);
        } else {
            showToast("Failed to update profile", true);
        }
    } catch (error) {
        console.error("Error updating profile:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// CHANGE PASSWORD
// ========================================

function openPasswordModal() {
    var passwordModal = document.getElementById('passwordModal');
    if (passwordModal) passwordModal.classList.add('show');
}

function closePasswordModal() {
    var passwordModal = document.getElementById('passwordModal');
    if (passwordModal) passwordModal.classList.remove('show');

    var currentPassword = document.getElementById('currentPassword');
    var newPassword = document.getElementById('newPassword');
    var confirmPassword = document.getElementById('confirmPassword');

    if (currentPassword) currentPassword.value = '';
    if (newPassword) newPassword.value = '';
    if (confirmPassword) confirmPassword.value = '';
}

async function changePassword() {
    var currentPassword = document.getElementById('currentPassword');
    var newPassword = document.getElementById('newPassword');
    var confirmPassword = document.getElementById('confirmPassword');

    var current = currentPassword ? currentPassword.value : '';
    var newPwd = newPassword ? newPassword.value : '';
    var confirm = confirmPassword ? confirmPassword.value : '';

    if (!current || !newPwd) {
        showToast("Please fill all fields", true);
        return;
    }

    if (newPwd !== confirm) {
        showToast("New passwords do not match", true);
        return;
    }

    if (newPwd.length < 6) {
        showToast("Password must be at least 6 characters", true);
        return;
    }

    try {
        var response = await fetch('https://localhost:7074/api/Auth/change-password', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ currentPassword: current, newPassword: newPwd })
        });

        if (response.ok) {
            closePasswordModal();
            showToast("Password changed successfully", false);
        } else {
            var error = await response.json();
            showToast(error.message || "Failed to change password", true);
        }
    } catch (error) {
        console.error("Error changing password:", error);
        showToast("Connection error", true);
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
// AUTO REFRESH
// ========================================

var refreshInterval = null;

function startAutoRefresh() {
    if (refreshInterval) clearInterval(refreshInterval);
    refreshInterval = setInterval(function () {
        updateSidebarBadges();
    }, 30000);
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
    console.log("Profile page loaded");
    loadProfile();
    startAutoRefresh();
    applyProfilePermissions();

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