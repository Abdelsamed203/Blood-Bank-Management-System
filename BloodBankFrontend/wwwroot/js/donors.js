// ========================================
// DONORS PAGE SCRIPT - WITH ROLE PERMISSIONS
// ========================================

// ========================================
// API CONFIGURATION
// ========================================
const API_URL = "https://localhost:7074/api/Donor";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";

// ========================================
// GLOBAL VARIABLES
// ========================================
let currentPage = 1;
let currentPageSize = 8;
let totalCount = 0;
let currentBloodFilter = "";
let currentStatusFilter = "";
let currentSearchTerm = "";
let editingId = null;
let badgeInterval = null;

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

// ✅ فقط Admin يقدر يضيف متبرعين
function canAddDonor() {
    return hasRole(['Admin']);
}

// ✅ فقط Admin يقدر يعدل أو يحذف
function canEditDelete() {
    return hasRole(['Admin']);
}

// ✅ Doctor و Staff يقدرون يضيفوا طلبات (سيتم في requests.js)
function canAddRequest() {
    return hasRole(['Admin', 'Doctor', 'Staff']);
}

function isAdmin() {
    return hasRole(['Admin']);
}

function isDoctor() {
    return hasRole(['Doctor']);
}

function isStaff() {
    return hasRole(['Staff']);
}

// ========================================
// APPLY PERMISSIONS ON PAGE
// ========================================

function applyDonorPermissions() {
    const userRole = getUserRole();
    console.log("🔐 Donors page - User role:", userRole);

    // 1. إخفاء زر إضافة متبرع (فقط Admin يظهره)
    if (!canAddDonor()) {
        const addBtn = document.querySelector('.btn-primary');
        if (addBtn) {
            addBtn.style.display = 'none';
            console.log("✅ Add donor button hidden for", userRole);
        }
    }

    // 2. إخفاء أزرار التعديل والحذف (فقط Admin يظهرهم)
    if (!canEditDelete()) {
        setTimeout(() => {
            document.querySelectorAll('.action-btn.edit, .action-btn.delete').forEach(btn => {
                btn.style.display = 'none';
            });
            console.log("✅ Edit/Delete buttons hidden for", userRole);
        }, 300);
    }

    // 3. إضافة رسالة توضيحية لـ Doctor و Staff
    if (!isAdmin()) {
        addViewOnlyMessage();
    }

    // 4. إضافة أيقونة الصلاحية
    addRoleBadge();
}

function addViewOnlyMessage() {
    const pageHeader = document.querySelector('.page-header');
    if (pageHeader && !document.querySelector('.view-only-message')) {
        const userRole = getUserRole();
        let message = '';
        let icon = 'fa-eye';

        if (isDoctor()) {
            message = '📋 You are in Doctor mode. You can view donors and create blood requests, but cannot add or edit donors.';
            icon = 'fa-stethoscope';
        } else {
            message = '👁️ You are in View Only mode. Only Admin can add, edit, or delete donors. You can still create blood requests.';
            icon = 'fa-eye';
        }

        const msgDiv = document.createElement('div');
        msgDiv.className = 'view-only-message';
        msgDiv.innerHTML = `<i class="fa-solid ${icon}"></i> ${message}`;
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
            text = 'Doctor (Can Create Requests)';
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
// USER DATA FUNCTIONS
// ========================================

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);
            const userNameSpan = document.getElementById('userName');
            if (userNameSpan) {
                userNameSpan.innerText = userData.name || userData.fullName || "Admin";
            }
            const userEmailSpan = document.getElementById('userEmail');
            if (userEmailSpan && userData.email) {
                userEmailSpan.innerText = userData.email;
            }
            const avatar = document.querySelector('.avatar');
            if (avatar) {
                const savedAvatar = localStorage.getItem('avatar');
                if (savedAvatar && savedAvatar !== 'null') {
                    avatar.style.backgroundImage = `url(${savedAvatar})`;
                    avatar.style.backgroundSize = 'cover';
                    avatar.style.backgroundPosition = 'center';
                    avatar.style.backgroundColor = 'transparent';
                    avatar.innerText = '';
                } else {
                    const name = userData.name || userData.fullName || "A";
                    avatar.style.backgroundImage = '';
                    avatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
                    avatar.innerText = name.charAt(0).toUpperCase();
                }
            }
            console.log("✅ User data loaded:", userData.name, "- Role:", userData.role);
        } catch (e) {
            console.error("Error parsing user data:", e);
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
    if (avatar) avatar.innerText = "A";
}

// ========================================
// NOTIFICATION BADGE FUNCTIONS
// ========================================

async function updateNotificationBadge() {
    try {
        const response = await fetch(NOTIFICATION_API + '/unread', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        if (response.ok) {
            const unreadNotifications = await response.json();
            const unreadCount = unreadNotifications.length;
            const notifBadge = document.getElementById('notifBadge');
            if (notifBadge) {
                if (unreadCount > 0) {
                    notifBadge.innerText = unreadCount;
                    notifBadge.style.display = 'inline-block';
                } else {
                    notifBadge.innerText = '0';
                    notifBadge.style.display = 'none';
                }
            }
            console.log(`🔔 Unread notifications: ${unreadCount}`);
        }
    } catch (error) {
        console.error('Error fetching notification badge:', error);
    }
}

function startBadgeRefresh() {
    if (badgeInterval) clearInterval(badgeInterval);
    updateNotificationBadge();
    badgeInterval = setInterval(updateNotificationBadge, 30000);
}

// ========================================
// HELPER FUNCTIONS
// ========================================
function getToken() {
    return localStorage.getItem("token");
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
        z-index: 2000;
        border: 1px solid rgba(168, 85, 247, 0.4);
        animation: slideIn 0.3s ease;
    `;
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showLoading() {
    const tbody = document.getElementById('donorsTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr class="loading-row"><td colspan="7"><i class="fa-solid fa-spinner fa-spin"></i> Loading...<\/td><\/tr>';
    }
}

// ========================================
// LOAD DONORS
// ========================================
async function loadDonors() {
    showLoading();
    try {
        let url = API_URL + "?page=" + currentPage + "&pageSize=" + currentPageSize;
        if (currentBloodFilter && currentBloodFilter !== "") {
            url = url + "&bloodType=" + encodeURIComponent(currentBloodFilter);
        }
        if (currentStatusFilter && currentStatusFilter !== "") {
            url = url + "&status=" + encodeURIComponent(currentStatusFilter);
        }
        if (currentSearchTerm && currentSearchTerm !== "") {
            url = url + "&search=" + encodeURIComponent(currentSearchTerm);
        }
        console.log("Fetching:", url);
        const response = await fetch(url, { headers: authHeaders() });
        if (!response.ok) {
            throw new Error("HTTP error! status: " + response.status);
        }
        const donors = await response.json();
        const totalCountHeader = response.headers.get('X-Total-Count');
        totalCount = totalCountHeader ? parseInt(totalCountHeader) : donors.length;
        renderTable(donors);
        renderPagination();
        loadStats();
        const donorsBadge = document.getElementById('donorsBadge');
        if (donorsBadge) donorsBadge.innerText = totalCount;
    } catch (error) {
        console.error("Error:", error);
        const tbody = document.getElementById('donorsTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="7">❌ Failed to load data<\/td><\/tr>';
        }
    }
}

// ========================================
// RENDER TABLE
// ========================================
function renderTable(donors) {
    const tbody = document.getElementById('donorsTableBody');
    if (!donors || donors.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="7">📭 No data available<\/td><\/tr>';
        return;
    }
    const canEdit = canEditDelete();
    let html = '';
    for (let i = 0; i < donors.length; i++) {
        const donor = donors[i];
        const actionButtons = canEdit ? `
            <div class="action-buttons">
                <button class="action-btn edit" onclick="editDonor(${donor.id})">
                    <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="action-btn delete" onclick="deleteDonor(${donor.id})">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
        ` : `<div class="action-buttons"><span style="color:#a0a0c0; font-size:11px;">—</span></div>`;

        html += `
            <tr>
                <td>
                    <div class="donor-cell">
                        <div class="donor-avatar">${getInitial(donor.name)}</div>
                        <div class="donor-info">
                            <div class="donor-name">${escapeHtml(donor.name)}</div>
                            <div class="donor-email">${escapeHtml(donor.email || '')}</div>
                        </div>
                    </div>
                </td>
                <td><span class="blood-badge blood-${getBloodClass(donor.bloodType)}">${donor.bloodType || '??'}</span></td>
                <td>${donor.phone || '—'}</td>
                <td>${donor.email || '—'}</td>
                <td>${donor.donationsCount || 0}</td>
                <td><span class="status-badge status-active">Active</span></td>
                <td>${actionButtons}</td>
            </tr>
        `;
    }
    tbody.innerHTML = html;
}

function renderPagination() {
    const totalPages = Math.ceil(totalCount / currentPageSize);
    const paginationDiv = document.getElementById('pagination');
    if (totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }
    let html = '';
    for (let i = 1; i <= totalPages; i++) {
        const activeClass = (i === currentPage) ? 'active' : '';
        html = html + `<button class="${activeClass}" onclick="goToPage(${i})">${i}</button>`;
    }
    paginationDiv.innerHTML = html;
}

async function loadStats() {
    try {
        const response = await fetch(API_URL + "/stats", { headers: authHeaders() });
        if (response.ok) {
            const stats = await response.json();
            document.getElementById('totalDonors').innerText = stats.totalDonors || 0;
            document.getElementById('activeDonors').innerText = stats.activeDonors || 0;
            document.getElementById('totalDonations').innerText = stats.totalDonations || 0;
            document.getElementById('monthlyDonations').innerText = stats.monthlyDonations || 0;
        }
    } catch (e) {
        console.log("Stats API not available");
    }
}

function goToPage(page) {
    currentPage = page;
    loadDonors();
}

function filterDonors() {
    currentBloodFilter = document.getElementById('bloodFilter').value;
    currentStatusFilter = document.getElementById('statusFilter').value;
    currentSearchTerm = document.getElementById('searchInput').value;
    currentPage = 1;
    loadDonors();
}

function getInitial(name) {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
}

function getBloodClass(bloodType) {
    const map = {
        'A+': 'Aplus', 'A-': 'Aminus',
        'B+': 'Bplus', 'B-': 'Bminus',
        'O+': 'Oplus', 'O-': 'Ominus',
        'AB+': 'ABplus', 'AB-': 'ABminus'
    };
    return map[bloodType] || 'Oplus';
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// ADD DONOR (فقط Admin)
// ========================================
async function addDonor() {
    if (!canAddDonor()) {
        showToast("❌ Only Admin can add donors", true);
        return;
    }

    const donorData = {
        name: document.getElementById("donorName").value,
        email: document.getElementById("donorEmail").value,
        bloodType: document.getElementById("donorBloodType").value,
        phone: document.getElementById("donorPhone").value,
        lastDonationDate: new Date().toISOString()
    };
    if (!donorData.name || !donorData.bloodType) {
        showToast("Please enter name and blood type", true);
        return;
    }
    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                'Authorization': 'Bearer ' + getToken()
            },
            body: JSON.stringify(donorData)
        });
        if (response.ok) {
            closeModal();
            currentPage = 1;
            loadDonors();
            showToast("✅ Donor added successfully", false);
        } else {
            showToast("❌ Error saving donor", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("❌ Connection failed", true);
    }
}

// ========================================
// DELETE DONOR (فقط Admin)
// ========================================
async function deleteDonor(id) {
    if (!canEditDelete()) {
        showToast("❌ Only Admin can delete donors", true);
        return;
    }
    if (!confirm('⚠️ Are you sure you want to delete this donor?')) return;
    try {
        const response = await fetch(API_URL + "/" + id, {
            method: 'DELETE',
            headers: authHeaders()
        });
        if (response.ok) {
            loadDonors();
            showToast("🗑️ Donor deleted successfully", false);
        } else {
            showToast("❌ Failed to delete", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("❌ Connection failed", true);
    }
}

// ========================================
// EDIT DONOR (فقط Admin)
// ========================================
function editDonor(id) {
    if (!canEditDelete()) {
        showToast("❌ Only Admin can edit donors", true);
        return;
    }

    fetch(API_URL + "/" + id, { headers: authHeaders() })
        .then(function (res) { return res.json(); })
        .then(function (donor) {
            editingId = id;
            document.getElementById("donorName").value = donor.name;
            document.getElementById("donorEmail").value = donor.email || '';
            document.getElementById("donorBloodType").value = donor.bloodType;
            document.getElementById("donorPhone").value = donor.phone || '';
            openModal();
            const saveBtn = document.querySelector('#donorModal .btn-save');
            saveBtn.innerText = 'Update';
            saveBtn.onclick = function () { updateDonor(); };
        })
        .catch(function (error) {
            console.error("Error:", error);
            showToast("Failed to load donor data", true);
        });
}

async function updateDonor() {
    if (!canEditDelete()) {
        showToast("❌ Only Admin can edit donors", true);
        return;
    }

    const donorData = {
        name: document.getElementById("donorName").value,
        email: document.getElementById("donorEmail").value,
        bloodType: document.getElementById("donorBloodType").value,
        phone: document.getElementById("donorPhone").value,
        lastDonationDate: new Date().toISOString()
    };
    try {
        const response = await fetch(API_URL + "/" + editingId, {
            method: 'PUT',
            headers: {
                "Content-Type": "application/json",
                'Authorization': 'Bearer ' + getToken()
            },
            body: JSON.stringify(donorData)
        });
        if (response.ok) {
            closeModal();
            loadDonors();
            showToast("✏️ Donor updated successfully", false);
            const saveBtn = document.querySelector('#donorModal .btn-save');
            saveBtn.innerText = 'Save';
            saveBtn.onclick = addDonor;
            editingId = null;
        } else {
            showToast("❌ Update failed", true);
        }
    } catch (error) {
        console.error("Error:", error);
        showToast("❌ Connection failed", true);
    }
}

// ========================================
// MODAL CONTROLS
// ========================================
function openModal() {
    if (!canAddDonor()) {
        showToast("❌ Only Admin can add donors", true);
        return;
    }
    document.getElementById("donorModal").classList.add("show");
}

function closeModal() {
    document.getElementById("donorModal").classList.remove("show");
    document.getElementById("donorName").value = '';
    document.getElementById("donorEmail").value = '';
    document.getElementById("donorBloodType").value = '';
    document.getElementById("donorPhone").value = '';
    const saveBtn = document.querySelector('#donorModal .btn-save');
    saveBtn.innerText = 'Save';
    saveBtn.onclick = addDonor;
    editingId = null;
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
// LOGOUT
// ========================================
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("avatar");
    localStorage.removeItem("lastLogin");
    window.location.href = "index.html";
}

// ========================================
// INITIALIZE
// ========================================
document.addEventListener('DOMContentLoaded', function () {
    if (!getToken()) {
        window.location.href = "index.html";
        return;
    }
    loadUserData();
    startBadgeRefresh();
    loadDonors();
    applyDonorPermissions();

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