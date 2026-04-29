// ========================================
// INVENTORY PAGE SCRIPT - WITH ROLE PERMISSIONS
// ========================================

const INVENTORY_API = "https://localhost:7074/api/BloodUnit";
const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";

let currentEditId = null;
let badgeRefreshInterval = null;
let lowStockAlertInterval = null;
let lastAlertTime = null;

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

function canEditInventory() {
    // Admin و Staff فقط يقدرون يحدثوا المخزون
    return hasRole(['Admin', 'Staff']);
}

function canAddBloodType() {
    // Admin و Staff فقط يقدرون يضيفوا فصائل دم جديدة
    return hasRole(['Admin', 'Staff']);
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

function applyInventoryPermissions() {
    const userRole = getUserRole();
    console.log("🔐 Inventory page - User role:", userRole);

    // إخفاء زر الإضافة إذا كان مش Admin ولا Staff
    if (!canAddBloodType()) {
        const addBtn = document.querySelector('.btn-primary');
        if (addBtn) {
            addBtn.style.display = 'none';
            console.log("✅ Add blood type button hidden for", userRole);
        }
    }

    // إخفاء أزرار التعديل إذا كان مش Admin ولا Staff
    if (!canEditInventory()) {
        setTimeout(() => {
            document.querySelectorAll('.edit-quantity').forEach(btn => {
                btn.style.display = 'none';
            });
            console.log("✅ Edit buttons hidden for", userRole);
        }, 300);
    }

    // إضافة رسالة توضيحية للمستخدمين العاديين
    if (!isAdmin() && !isStaff()) {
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
            <span>You are in <strong>View Only</strong> mode. Only Admin and Staff can update inventory.</span>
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
            text = 'Doctor (View Only)';
        } else if (userRole === 'Staff') {
            icon = 'fa-truck';
            color = '#3b82f6';
            text = 'Staff (Can Update)';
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

function showToast(message, isError = false) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function getQuantityClass(quantity) {
    if (quantity === 0) return 'quantity-zero';
    if (quantity < 5) return 'quantity-critical';
    if (quantity < 10) return 'quantity-low';
    if (quantity < 30) return 'quantity-medium';
    return 'quantity-high';
}

function getBloodIconClass(bloodType) {
    return bloodType.replace('+', 'plus').replace('-', 'minus');
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// LOW STOCK ALERT SYSTEM
// ========================================

function closeStockAlert() {
    const alert = document.getElementById('stockAlert');
    if (alert) alert.remove();
}

function showLowStockAlert(level, title, items) {
    const now = new Date();
    if (lastAlertTime && (now - lastAlertTime) < 3600000 && level === 'warning') {
        return;
    }

    let message = '';
    if (Array.isArray(items)) {
        if (items[0] && items[0].type) {
            message = items.map(i => `${i.type}: ${i.qty} units`).join('\n');
        } else {
            message = items.join(', ');
        }
    }

    const alertHtml = `
        <div class="stock-alert ${level}" id="stockAlert">
            <div class="alert-icon">
                <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <div class="alert-content">
                <div class="alert-title">${title}</div>
                <div class="alert-message">${message}</div>
            </div>
            <button class="alert-close" onclick="closeStockAlert()">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    `;

    const existingAlert = document.querySelector('.stock-alert');
    if (existingAlert) existingAlert.remove();

    document.body.insertAdjacentHTML('beforeend', alertHtml);

    setTimeout(() => {
        const alert = document.getElementById('stockAlert');
        if (alert) alert.remove();
    }, 10000);

    lastAlertTime = now;
    showToast(`${title}: ${items.length} item(s) need attention`, true);
}

async function checkLowStock() {
    try {
        const response = await fetch(INVENTORY_API, { headers: authHeaders() });
        if (response.ok) {
            const units = await response.json();
            const criticalStock = [];
            const lowStock = [];
            const outOfStock = [];

            for (let i = 0; i < units.length; i++) {
                const unit = units[i];
                if (unit.quantity === 0) {
                    outOfStock.push(unit.bloodType);
                } else if (unit.quantity < 5) {
                    criticalStock.push({ type: unit.bloodType, qty: unit.quantity });
                } else if (unit.quantity < 10) {
                    lowStock.push({ type: unit.bloodType, qty: unit.quantity });
                }
            }

            if (outOfStock.length > 0) {
                showLowStockAlert('critical', 'OUT OF STOCK', outOfStock);
            }
            if (criticalStock.length > 0) {
                showLowStockAlert('critical', 'CRITICAL LOW STOCK', criticalStock);
            }
            if (lowStock.length > 0) {
                showLowStockAlert('warning', 'Low Stock Warning', lowStock);
            }

            updateLowStockIndicators(units);
            return { criticalStock, lowStock, outOfStock };
        }
    } catch (error) {
        console.error("Error checking stock:", error);
    }
}

function updateLowStockIndicators(units) {
    const lowStockCount = units.filter(u => u.quantity < 10 && u.quantity > 0).length;
    const outOfStockCount = units.filter(u => u.quantity === 0).length;
    const totalLowStock = lowStockCount + outOfStockCount;

    const lowStockBadge = document.getElementById('lowStockBadge');
    if (lowStockBadge) {
        if (totalLowStock > 0) {
            lowStockBadge.innerText = totalLowStock;
            lowStockBadge.style.display = 'inline-block';
        } else {
            lowStockBadge.style.display = 'none';
        }
    }

    const lowStockCountEl = document.getElementById('lowStockCount');
    if (lowStockCountEl) lowStockCountEl.innerText = lowStockCount;
}

function startLowStockChecker() {
    if (lowStockAlertInterval) clearInterval(lowStockAlertInterval);
    checkLowStock();
    lowStockAlertInterval = setInterval(checkLowStock, 300000);
}

function stopLowStockChecker() {
    if (lowStockAlertInterval) {
        clearInterval(lowStockAlertInterval);
        lowStockAlertInterval = null;
    }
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

function startBadgeAutoRefresh() {
    if (badgeRefreshInterval) clearInterval(badgeRefreshInterval);
    updateSidebarBadges();
    badgeRefreshInterval = setInterval(updateSidebarBadges, 10000);
}

// ========================================
// LOAD INVENTORY DATA
// ========================================

async function loadInventory() {
    try {
        console.log("Loading inventory data...");

        const response = await fetch(INVENTORY_API, {
            method: 'GET',
            headers: authHeaders()
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const bloodUnits = await response.json();
        console.log("Inventory loaded:", bloodUnits);

        renderInventory(bloodUnits);
        updateStats(bloodUnits);

    } catch (error) {
        console.error("Error loading inventory:", error);
        showToast("Failed to load inventory data", true);

        const grid = document.getElementById('bloodGrid');
        if (grid) {
            grid.innerHTML = `
                <div class="loading-state">
                    <i class="fa-solid fa-circle-exclamation"></i>
                    <p>Failed to load inventory. Please check if server is running.</p>
                    <button onclick="loadInventory()" style="margin-top: 20px; background: #a855f7; border: none; padding: 10px 20px; border-radius: 30px; color: white; cursor: pointer;">
                        <i class="fa-solid fa-rotate-right"></i> Retry
                    </button>
                </div>
            `;
        }
    }
}

// ========================================
// RENDER INVENTORY GRID
// ========================================

function renderInventory(bloodUnits) {
    const grid = document.getElementById('bloodGrid');

    if (!bloodUnits || bloodUnits.length === 0) {
        grid.innerHTML = `
            <div class="loading-state">
                <i class="fa-regular fa-folder-open"></i>
                <p>No blood types found. Click "Add Blood Type" to get started.</p>
            </div>
        `;
        return;
    }

    const canEdit = canEditInventory();
    let html = '';
    for (let i = 0; i < bloodUnits.length; i++) {
        const unit = bloodUnits[i];
        const iconClass = getBloodIconClass(unit.bloodType);
        const quantityClass = getQuantityClass(unit.quantity);

        let cardClass = '';
        let stockBadge = '';
        if (unit.quantity === 0) {
            cardClass = 'critical-stock';
            stockBadge = '<span class="critical-stock-badge">OUT</span>';
        } else if (unit.quantity < 5) {
            cardClass = 'critical-stock';
            stockBadge = '<span class="critical-stock-badge">CRITICAL</span>';
        } else if (unit.quantity < 10) {
            cardClass = 'low-stock';
            stockBadge = '<span class="low-stock-badge">LOW</span>';
        }

        const editButton = canEdit ? `
            <button class="edit-quantity" onclick="openEditModal(${unit.id}, '${escapeHtml(unit.bloodType)}', ${unit.quantity})">
                <i class="fa-regular fa-pen-to-square"></i> Update
            </button>
        ` : `<div class="no-edit-badge"><i class="fa-solid fa-lock"></i> View Only</div>`;

        html += `
            <div class="blood-type-card ${cardClass}">
                <div class="blood-type-icon ${iconClass}">
                    <i class="fa-solid fa-droplet"></i>
                </div>
                <div class="blood-type-name">
                    ${escapeHtml(unit.bloodType)} ${stockBadge}
                </div>
                <div class="blood-type-quantity ${quantityClass}">
                    ${unit.quantity} <span class="quantity-unit">units</span>
                </div>
                ${editButton}
            </div>
        `;
    }
    grid.innerHTML = html;
}

// ========================================
// UPDATE STATS
// ========================================

function updateStats(bloodUnits) {
    const totalUnits = bloodUnits.reduce((sum, u) => sum + u.quantity, 0);
    const bloodTypesCount = bloodUnits.length;
    const lowStockCount = bloodUnits.filter(u => u.quantity < 10 && u.quantity > 0).length;

    const totalUnitsEl = document.getElementById('totalUnits');
    const bloodTypesCountEl = document.getElementById('bloodTypesCount');
    const lowStockCountEl = document.getElementById('lowStockCount');
    const lastUpdatedEl = document.getElementById('lastUpdated');

    if (totalUnitsEl) totalUnitsEl.innerText = totalUnits;
    if (bloodTypesCountEl) bloodTypesCountEl.innerText = bloodTypesCount;
    if (lowStockCountEl) lowStockCountEl.innerText = lowStockCount;

    if (bloodUnits.length > 0) {
        let latestDate = new Date(bloodUnits[0].lastUpdated || Date.now());
        for (let i = 1; i < bloodUnits.length; i++) {
            const date = new Date(bloodUnits[i].lastUpdated || Date.now());
            if (date > latestDate) latestDate = date;
        }
        if (lastUpdatedEl) lastUpdatedEl.innerText = latestDate.toLocaleDateString();
    } else {
        if (lastUpdatedEl) lastUpdatedEl.innerText = '-';
    }
}

// ========================================
// UPDATE QUANTITY
// ========================================

function openEditModal(id, bloodType, quantity) {
    if (!canEditInventory()) {
        showToast("You don't have permission to update inventory", true);
        return;
    }

    currentEditId = id;
    const editBloodTypeEl = document.getElementById('editBloodType');
    const editQuantityEl = document.getElementById('editQuantity');
    const editModal = document.getElementById('editModal');

    if (editBloodTypeEl) editBloodTypeEl.innerText = bloodType;
    if (editQuantityEl) editQuantityEl.value = quantity;
    if (editModal) editModal.classList.add('show');
}

function closeEditModal() {
    const editModal = document.getElementById('editModal');
    if (editModal) editModal.classList.remove('show');
    currentEditId = null;
}

async function updateQuantity() {
    if (!canEditInventory()) {
        showToast("You don't have permission to update inventory", true);
        return;
    }

    const editQuantityEl = document.getElementById('editQuantity');
    if (!editQuantityEl) return;

    const newQuantity = parseInt(editQuantityEl.value);

    if (isNaN(newQuantity) || newQuantity < 0) {
        showToast("Please enter a valid quantity", true);
        return;
    }

    try {
        const response = await fetch(`${INVENTORY_API}/${currentEditId}/quantity/${newQuantity}`, {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            closeEditModal();
            loadInventory();
            updateSidebarBadges();
            showToast("Quantity updated successfully", false);
        } else {
            showToast("Failed to update quantity", true);
        }
    } catch (error) {
        console.error("Error updating quantity:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// ADD BLOOD TYPE
// ========================================

function openAddBloodModal() {
    if (!canAddBloodType()) {
        showToast("You don't have permission to add blood types", true);
        return;
    }

    const newBloodTypeEl = document.getElementById('newBloodType');
    const newQuantityEl = document.getElementById('newQuantity');
    const addModal = document.getElementById('addModal');

    if (newBloodTypeEl) newBloodTypeEl.value = '';
    if (newQuantityEl) newQuantityEl.value = '';
    if (addModal) addModal.classList.add('show');
}

function closeAddModal() {
    const addModal = document.getElementById('addModal');
    if (addModal) addModal.classList.remove('show');
}

async function addBloodType() {
    if (!canAddBloodType()) {
        showToast("You don't have permission to add blood types", true);
        return;
    }

    const newBloodTypeEl = document.getElementById('newBloodType');
    const newQuantityEl = document.getElementById('newQuantity');

    const bloodType = newBloodTypeEl ? newBloodTypeEl.value : '';
    const quantity = parseInt(newQuantityEl ? newQuantityEl.value : '0');

    if (!bloodType) {
        showToast("Please select a blood type", true);
        return;
    }

    if (isNaN(quantity) || quantity < 0) {
        showToast("Please enter a valid quantity", true);
        return;
    }

    try {
        const response = await fetch(INVENTORY_API, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ bloodType, quantity })
        });

        if (response.ok) {
            closeAddModal();
            loadInventory();
            updateSidebarBadges();
            showToast("Blood type added successfully", false);
        } else {
            showToast("Failed to add blood type", true);
        }
    } catch (error) {
        console.error("Error adding blood type:", error);
        showToast("Connection error", true);
    }
}

// ========================================
// LOAD USER DATA
// ========================================

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);
            const userNameEl = document.getElementById('userName');
            const userEmailEl = document.getElementById('userEmail');
            const userAvatar = document.getElementById('userAvatar');
            const savedAvatar = localStorage.getItem('avatar');

            if (userNameEl) userNameEl.innerText = userData.name || "Admin";
            if (userEmailEl) userEmailEl.innerText = userData.email || "admin@bbms.com";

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
                    userAvatar.innerText = (userData.name || "A").charAt(0).toUpperCase();
                }
            }

            console.log(`✅ User data loaded: ${userData.name} - Role: ${userData.role}`);
        } catch (e) {
            console.error("Error parsing user data:", e);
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
    console.log("Inventory page loaded");
    loadUserData();
    loadInventory();
    startBadgeAutoRefresh();
    startLowStockChecker();
    applyInventoryPermissions();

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