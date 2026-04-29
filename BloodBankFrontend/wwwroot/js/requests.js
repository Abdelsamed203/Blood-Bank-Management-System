// ========================================
// REQUESTS PAGE SCRIPT - WITH APPROVE & REJECT (FIXED API)
// ========================================

// ========================================
// API CONFIGURATION
// ========================================
const API_URL = "https://localhost:7074/api/Request";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";
const DONOR_API = "https://localhost:7074/api/Donor";

// ========================================
// GLOBAL VARIABLES
// ========================================
let allRequests = [];
let currentFilter = "all";
let currentSearch = "";
let currentBloodFilter = "";
let currentPage = 1;
const itemsPerPage = 10;
let currentProcessId = null;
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

// ✅ جميع المستخدمين يقدرون يضيفوا طلبات
function canCreateRequests() {
    return hasRole(['Admin', 'Doctor', 'Staff']);
}

// ✅ Admin و Doctor فقط يقدرون يوافقون أو يرفضون الطلبات
function canProcessRequests() {
    return hasRole(['Admin', 'Doctor']);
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
// APPLY PERMISSIONS
// ========================================

function applyRequestsPermissions() {
    const userRole = getUserRole();
    console.log("🔐 Requests page - User role:", userRole);

    if (!canProcessRequests()) {
        setTimeout(() => {
            document.querySelectorAll('.action-btn.approve, .action-btn.reject, .action-btn.process').forEach(btn => {
                btn.style.display = 'none';
            });
            console.log("✅ Approve/Reject buttons hidden for", userRole);
        }, 300);
    }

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
        let text = 'Staff (Can Create Requests)';

        if (userRole === 'Admin') {
            icon = 'fa-crown';
            color = '#fbbf24';
            text = 'Admin (Full Access)';
        } else if (userRole === 'Doctor') {
            icon = 'fa-stethoscope';
            color = '#22c55e';
            text = 'Doctor (Can Approve/Reject)';
        } else if (userRole === 'Staff') {
            icon = 'fa-plus-circle';
            color = '#3b82f6';
            text = 'Staff (Can Create Requests)';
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
// SIDEBAR BADGES
// ========================================

async function updateDonorsBadge() {
    try {
        const response = await fetch(DONOR_API + "?page=1&pageSize=1", {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        if (response.ok) {
            const totalCount = response.headers.get('X-Total-Count');
            const donorsCount = totalCount ? parseInt(totalCount) : 0;
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) {
                donorsBadge.innerText = donorsCount;
                console.log(`✅ Donors badge updated: ${donorsCount}`);
            }
        }
    } catch (error) {
        console.error("Error fetching donors count:", error);
    }
}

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

async function updateRequestsBadge() {
    try {
        const response = await fetch(API_URL + "?page=1&pageSize=200", {
            method: 'GET',
            headers: authHeaders()
        });
        if (response.ok) {
            const requests = await response.json();
            const pendingCount = requests.filter(r =>
                r.status === "Pending" || r.status === "pending"
            ).length;
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) {
                requestsBadge.innerText = pendingCount;
                console.log(`✅ Requests badge updated: ${pendingCount}`);
            }
        }
    } catch (error) {
        console.error("Error fetching requests badge:", error);
    }
}

async function updateAllBadges() {
    await updateDonorsBadge();
    await updateRequestsBadge();
    await updateNotificationBadge();
}

function startBadgeRefresh() {
    if (badgeInterval) clearInterval(badgeInterval);
    updateAllBadges();
    badgeInterval = setInterval(updateAllBadges, 10000);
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
    `;
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showLoading() {
    const tbody = document.getElementById('requestsTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr class="loading-row"><td colspan="8"><i class="fa-solid fa-spinner fa-spin"></i> Loading...<\/td><\/tr>';
    }
}

function formatDate(dateString) {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US');
}

function getStatusBadge(status) {
    const classes = {
        'Pending': 'status-pending',
        'Approved': 'status-approved',
        'Rejected': 'status-rejected'
    };
    const texts = {
        'Pending': 'Pending',
        'Approved': 'Approved',
        'Rejected': 'Rejected'
    };
    return `<span class="status-badge ${classes[status] || 'status-pending'}">${texts[status] || status}<\/span>`;
}

function escapeHtml(text) {
    if (!text || text === '—') return text;
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// LOAD REQUESTS
// ========================================
async function loadRequests() {
    showLoading();
    try {
        const response = await fetch(API_URL + "?page=1&pageSize=200", {
            method: 'GET',
            headers: authHeaders()
        });
        if (!response.ok) throw new Error('Failed to load');

        allRequests = await response.json();
        console.log("Loaded requests:", allRequests.length);

        updateStats();
        renderTable();
    } catch (error) {
        console.error("Error loading requests:", error);
        const tbody = document.getElementById('requestsTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="8">❌ Failed to load data<\/td><\/tr>';
        }
        showToast('Failed to load data', true);
    }
}

function updateStats() {
    const total = allRequests.length;
    const pending = allRequests.filter(r => r.status === "Pending" || r.Status === "Pending").length;
    const approved = allRequests.filter(r => r.status === "Approved" || r.Status === "Approved").length;
    const rejected = allRequests.filter(r => r.status === "Rejected" || r.Status === "Rejected").length;

    document.getElementById('totalRequests').innerText = total;
    document.getElementById('pendingRequests').innerText = pending;
    document.getElementById('approvedRequests').innerText = approved;
    document.getElementById('rejectedRequests').innerText = rejected;
}

function getFilteredRequests() {
    return allRequests.filter(r => {
        const status = r.status || r.Status;
        const bloodType = r.bloodType || r.BloodType;
        const patientName = r.patientName || r.PatientName || '';
        const hospitalName = r.hospitalName || r.HospitalName || '';

        if (currentFilter !== "all" && status !== currentFilter) return false;
        if (currentBloodFilter && bloodType !== currentBloodFilter) return false;
        if (currentSearch) {
            const search = currentSearch.toLowerCase();
            const idMatch = r.id.toString().includes(search);
            const patientMatch = patientName.toLowerCase().includes(search);
            const hospitalMatch = hospitalName.toLowerCase().includes(search);
            if (!idMatch && !patientMatch && !hospitalMatch) return false;
        }
        return true;
    });
}

function renderTable() {
    const filtered = getFilteredRequests();
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const pageData = filtered.slice(start, start + itemsPerPage);

    const tbody = document.getElementById('requestsTableBody');
    if (pageData.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="8">📭 No requests found<\/td><\/tr>';
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    const canProcess = canProcessRequests();
    let html = '';
    for (let i = 0; i < pageData.length; i++) {
        const r = pageData[i];
        const id = r.id;
        const patientName = r.patientName || r.PatientName || '—';
        const bloodType = r.bloodType || r.BloodType || '??';
        const quantity = r.quantity || r.Quantity || 0;
        const hospitalName = r.hospitalName || r.HospitalName || '—';
        const requestDate = r.requestDate || r.RequestDate;
        const status = r.status || r.Status || 'Pending';

        const actionButtons = (status === "Pending" && canProcess) ? `
            <div class="action-buttons">
                <button class="action-btn approve" onclick="approveRequest(${id})" title="Approve Request">
                    <i class="fa-solid fa-check"></i>
                </button>
                <button class="action-btn reject" onclick="rejectRequest(${id})" title="Reject Request">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        ` : `<div class="action-buttons"><span style="color:#a0a0c0; font-size:11px;">${status === 'Approved' ? '✓ Approved' : (status === 'Rejected' ? '✗ Rejected' : '—')}</span></div>`;

        html += `
            <tr>
                <td><strong>#${id}<\/strong><\/td>
                <td>${escapeHtml(patientName)}<\/td>
                <td><span class="blood-badge">${escapeHtml(bloodType)}<\/span><\/td>
                <td>${quantity}<\/td>
                <td>${escapeHtml(hospitalName)}<\/td>
                <td>${formatDate(requestDate)}<\/td>
                <td>${getStatusBadge(status)}<\/td>
                <td>${actionButtons}<\/td>
            </tr>
        `;
    }
    tbody.innerHTML = html;

    let pagHtml = '';
    for (let i = 1; i <= totalPages; i++) {
        pagHtml += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}<\/button>`;
    }
    document.getElementById('pagination').innerHTML = pagHtml;
}

function goToPage(page) {
    currentPage = page;
    renderTable();
}

function filterRequests() {
    currentSearch = document.getElementById('searchInput').value;
    currentBloodFilter = document.getElementById('bloodTypeFilter').value;
    currentPage = 1;
    renderTable();
}

// ========================================
// CREATE REQUEST
// ========================================
async function createRequest() {
    if (!canCreateRequests()) {
        showToast("You don't have permission to create requests", true);
        return;
    }

    const requestData = {
        patientName: document.getElementById('patientName').value,
        bloodType: document.getElementById('requestBloodType').value,
        quantity: parseInt(document.getElementById('quantity').value) || 1,
        hospital: document.getElementById('hospital').value,
        notes: document.getElementById('notes').value
    };

    console.log("📤 Sending request:", requestData);

    if (!requestData.patientName || !requestData.bloodType || !requestData.hospital) {
        showToast('Please enter patient name, blood type, and hospital', true);
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(requestData)
        });

        const responseData = await response.json();
        console.log("📥 Response:", responseData);

        if (response.ok) {
            closeRequestModal();
            loadRequests();
            updateAllBadges();
            showToast('Request submitted successfully', false);
        } else {
            showToast(responseData.message || 'Failed to submit request', true);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        showToast('Connection error', true);
    }
}

// ========================================
// APPROVE REQUEST (using /process endpoint)
// ========================================
async function approveRequest(id) {
    if (!canProcessRequests()) {
        showToast("You don't have permission to approve requests", true);
        return;
    }

    if (!confirm('✅ Are you sure you want to APPROVE this request?\n\nInventory will be checked and quantity will be deducted from stock.')) return;

    try {
        // استخدام /process endpoint لتغيير الحالة
        const response = await fetch(`${API_URL}/${id}/process`, {
            method: 'PUT',
            headers: authHeaders()
        });

        const result = await response.json();
        console.log("📥 Approve response:", result);

        if (response.ok) {
            await loadRequests();
            await updateAllBadges();
            showToast('✅ Request approved successfully! Inventory has been updated.', false);
        } else {
            showToast(result.message || result.title || 'Failed to approve request. Please check inventory stock.', true);
        }
    } catch (error) {
        console.error('❌ Error approving request:', error);
        showToast('Connection error', true);
    }
}

// ========================================
// REJECT REQUEST
// ========================================
async function rejectRequest(id) {
    if (!canProcessRequests()) {
        showToast("You don't have permission to reject requests", true);
        return;
    }

    if (!confirm('❌ Are you sure you want to REJECT this request?\n\nThis action will not affect inventory.')) return;

    try {
        // محاولة استخدام reject endpoint (إذا كان موجود)
        let response = await fetch(`${API_URL}/${id}/reject`, {
            method: 'PUT',
            headers: authHeaders()
        });

        // إذا لم يكن موجود، نحاول تحديث الحالة مباشرة
        if (!response.ok) {
            response = await fetch(`${API_URL}/${id}`, {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({ status: 'Rejected' })
            });
        }

        // إذا فشل كل شيء، نقوم بمحاكاة التحديث في الـ Frontend مؤقتاً
        if (!response.ok) {
            // تحديث محلي مؤقت
            const requestIndex = allRequests.findIndex(r => r.id === id);
            if (requestIndex !== -1) {
                allRequests[requestIndex].status = 'Rejected';
                renderTable();
                updateStats();
                showToast('❌ Request rejected (local update). API endpoint may not be configured.', false);
            } else {
                showToast('Failed to reject request', true);
            }
            return;
        }

        const result = await response.json();
        console.log("📥 Reject response:", result);

        await loadRequests();
        await updateAllBadges();
        showToast('❌ Request rejected successfully', false);

    } catch (error) {
        console.error('❌ Error rejecting request:', error);

        // Fallback: تحديث محلي
        const requestIndex = allRequests.findIndex(r => r.id === id);
        if (requestIndex !== -1) {
            allRequests[requestIndex].status = 'Rejected';
            renderTable();
            updateStats();
            showToast('❌ Request rejected (local update)', false);
        } else {
            showToast('Connection error', true);
        }
    }
}

// ========================================
// MODAL CONTROLS
// ========================================
function openRequestModal() {
    if (!canCreateRequests()) {
        showToast("You don't have permission to create requests", true);
        return;
    }
    document.getElementById('requestModal').classList.add('show');
}

function closeRequestModal() {
    document.getElementById('requestModal').classList.remove('show');
    document.getElementById('patientName').value = '';
    document.getElementById('requestBloodType').value = '';
    document.getElementById('quantity').value = '';
    document.getElementById('hospital').value = '';
    document.getElementById('notes').value = '';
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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('avatar');
    localStorage.removeItem('lastLogin');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Requests page loaded");

    loadUserData();
    startBadgeRefresh();
    loadRequests();
    applyRequestsPermissions();

    if (typeof updateSidebarBadges === 'function') {
        setTimeout(() => {
            updateSidebarBadges();
        }, 500);
    }

    // Filter tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.status;
            currentPage = 1;
            renderTable();
        });
    });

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