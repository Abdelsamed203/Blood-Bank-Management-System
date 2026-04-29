const API_BASE = "https://localhost:7074/api";
const NOTIFICATION_API = API_BASE + "/Notification";
const DONOR_API = API_BASE + "/Donor";
const REQUEST_API = API_BASE + "/Request";

let allNotifications = [];
let currentFilter = "all";
let currentDetailNotification = null;
let badgeInterval = null;

function getToken() {
    return localStorage.getItem('token');
}

function authHeaders() {
    const token = getToken();
    return {
        'Authorization': token ? 'Bearer ' + token : '',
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
    setTimeout(function () { if (toast.parentNode) toast.remove(); }, 3000);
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
    if (minutes < 60) return minutes + ' minute' + (minutes > 1 ? 's' : '') + ' ago';
    if (hours < 24) return hours + ' hour' + (hours > 1 ? 's' : '') + ' ago';
    return days + ' day' + (days > 1 ? 's' : '') + ' ago';
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString();
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getUserRole() {
    const user = localStorage.getItem('user');
    if (user) {
        try {
            return JSON.parse(user).role || 'Staff';
        } catch (e) { }
    }
    return 'Staff';
}

function isAdmin() {
    return getUserRole() === 'Admin';
}

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            const userName = document.getElementById('userName');
            const userEmail = document.getElementById('userEmail');
            const userAvatar = document.getElementById('userAvatar');

            if (userName) userName.innerText = user.name || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';

            if (userAvatar) {
                const savedAvatar = localStorage.getItem('avatar');
                if (savedAvatar && savedAvatar !== 'null' && savedAvatar !== 'undefined') {
                    userAvatar.style.backgroundImage = 'url(' + savedAvatar + ')';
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
        } catch (e) {
            console.error("Error loading user data:", e);
        }
    }
}

async function updateSidebarBadges() {
    try {
        const donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1", {
            method: 'GET',
            headers: authHeaders()
        });
        if (donorsRes.ok) {
            const totalCount = donorsRes.headers.get('X-Total-Count');
            const totalDonors = totalCount ? parseInt(totalCount) : 0;
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = totalDonors;
        }

        const requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=200", {
            method: 'GET',
            headers: authHeaders()
        });
        if (requestsRes.ok) {
            const requests = await requestsRes.json();
            const pendingCount = requests.filter(function (r) {
                return r.status === "Pending" || r.status === "pending";
            }).length;
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pendingCount;
        }

        const unreadCount = allNotifications.filter(function (n) { return !n.isRead; }).length;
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
    } catch (error) {
        console.error("Error updating badges:", error);
    }
}

async function loadNotifications() {
    try {
        const response = await fetch(NOTIFICATION_API, {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            let data = await response.json();
            if (data.items) {
                allNotifications = data.items;
            } else if (Array.isArray(data)) {
                allNotifications = data;
            } else {
                allNotifications = [];
            }
            console.log("Loaded " + allNotifications.length + " notifications");
            updateStats();
            renderNotifications();
            updateSidebarBadges();
        } else {
            console.log("Failed to load notifications, using demo data");
            loadDemoNotifications();
        }
    } catch (error) {
        console.error("Error loading notifications:", error);
        loadDemoNotifications();
    }
}

function loadDemoNotifications() {
    allNotifications = [
        {
            id: 1,
            title: "New Blood Request",
            message: "New blood request created for patient Ahmed Mohamed with type A+ (2 units)",
            type: "blood_request",
            isRead: false,
            createdAt: new Date().toISOString(),
            link: "/requests.html"
        },
        {
            id: 2,
            title: "Blood Request Approved",
            message: "Your request for 2 units of A+ blood has been approved",
            type: "request_approved",
            isRead: true,
            createdAt: new Date(Date.now() - 3600000).toISOString(),
            link: "/requests.html"
        },
        {
            id: 3,
            title: "Low Stock Alert",
            message: "O- blood stock is critically low: only 5 units remaining",
            type: "low_stock",
            isRead: false,
            createdAt: new Date(Date.now() - 7200000).toISOString(),
            link: "/inventory.html"
        },
        {
            id: 4,
            title: "Appointment Reminder",
            message: "You have a donation appointment tomorrow at 10:00 AM at Al Salam Hospital",
            type: "appointment_reminder",
            isRead: false,
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            link: "/appointments.html"
        }
    ];
    updateStats();
    renderNotifications();
    updateSidebarBadges();
}

function updateStats() {
    const total = allNotifications.length;
    const unread = allNotifications.filter(function (n) { return !n.isRead; }).length;
    const read = total - unread;

    const totalEl = document.getElementById('totalCount');
    const unreadEl = document.getElementById('unreadCount');
    const readEl = document.getElementById('readCount');

    if (totalEl) totalEl.innerText = total;
    if (unreadEl) unreadEl.innerText = unread;
    if (readEl) readEl.innerText = read;
}

function renderNotifications() {
    let filtered = [];

    for (var i = 0; i < allNotifications.length; i++) {
        var n = allNotifications[i];
        if (currentFilter === 'unread' && n.isRead) continue;
        if (currentFilter === 'read' && !n.isRead) continue;
        if (currentFilter !== 'all' && currentFilter !== 'unread' && currentFilter !== 'read' && n.type !== currentFilter) continue;
        filtered.push(n);
    }

    const container = document.getElementById('notificationsList');
    if (!container) return;

    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-notifications"><i class="fa-regular fa-bell-slash"></i><h3>No Notifications</h3><p>You\'re all caught up!</p></div>';
        return;
    }

    let html = '';
    for (var i = 0; i < filtered.length; i++) {
        var n = filtered[i];
        var iconClass = 'info';
        var icon = 'fa-circle-info';

        if (n.type === 'blood_request' || n.type === 'request_approved' || n.type === 'request_rejected') {
            iconClass = 'warning';
            icon = 'fa-triangle-exclamation';
        } else if (n.type === 'low_stock') {
            iconClass = 'danger';
            icon = 'fa-circle-exclamation';
        } else if (n.type === 'appointment_reminder') {
            iconClass = 'info';
            icon = 'fa-calendar-check';
        }

        var priorityClass = '';
        var priorityIcon = '';
        if (n.type === 'low_stock') {
            priorityClass = 'priority-high';
            priorityIcon = '<i class="fa-solid fa-circle-exclamation" style="color:#ff2d6f; font-size:10px;"></i>';
        }

        html += '<div class="notification-item ' + (!n.isRead ? 'unread' : '') + ' ' + priorityClass + '" data-id="' + n.id + '" onclick="handleNotificationClick(' + n.id + ')">';
        html += '<div class="notif-icon ' + iconClass + '"><i class="fa-solid ' + icon + '"></i></div>';
        html += '<div class="notif-content">';
        html += '<div class="notif-title">' + priorityIcon + ' ' + escapeHtml(n.title);
        if (!n.isRead) html += '<span class="notif-badge">New</span>';
        html += '</div>';
        html += '<div class="notif-message">' + escapeHtml(n.message) + '</div>';
        html += '<div class="notif-time"><i class="fa-regular fa-clock"></i> ' + formatTimeAgo(n.createdAt) + '</div>';
        html += '</div>';
        html += '<div class="notif-actions" onclick="event.stopPropagation()">';
        if (!n.isRead) {
            html += '<button class="notif-action-btn mark-read" onclick="markAsRead(' + n.id + ')" title="Mark as read"><i class="fa-regular fa-envelope-open"></i></button>';
        }
        html += '<button class="notif-action-btn delete" onclick="deleteNotification(' + n.id + ')" title="Delete"><i class="fa-regular fa-trash-can"></i></button>';
        html += '</div></div>';
    }
    container.innerHTML = html;
}

async function markAsRead(id) {
    try {
        const response = await fetch(NOTIFICATION_API + '/' + id + '/mark-read', {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            for (var i = 0; i < allNotifications.length; i++) {
                if (allNotifications[i].id === id) {
                    allNotifications[i].isRead = true;
                    break;
                }
            }
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            showToast("Notification marked as read", false);
            return true;
        } else {
            for (var j = 0; j < allNotifications.length; j++) {
                if (allNotifications[j].id === id) {
                    allNotifications[j].isRead = true;
                    break;
                }
            }
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            showToast("Notification marked as read (local)", false);
            return true;
        }
    } catch (error) {
        console.error("Error marking as read:", error);
        for (var k = 0; k < allNotifications.length; k++) {
            if (allNotifications[k].id === id) {
                allNotifications[k].isRead = true;
                break;
            }
        }
        renderNotifications();
        updateStats();
        updateSidebarBadges();
        return true;
    }
}

async function markAllAsRead() {
    try {
        const response = await fetch(NOTIFICATION_API + '/mark-all-read', {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            for (var i = 0; i < allNotifications.length; i++) {
                allNotifications[i].isRead = true;
            }
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            showToast("All notifications marked as read", false);
        } else {
            for (var j = 0; j < allNotifications.length; j++) {
                allNotifications[j].isRead = true;
            }
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            showToast("All notifications marked as read (local)", false);
        }
    } catch (error) {
        console.error("Error marking all as read:", error);
        for (var k = 0; k < allNotifications.length; k++) {
            allNotifications[k].isRead = true;
        }
        renderNotifications();
        updateStats();
        updateSidebarBadges();
        showToast("All notifications marked as read (local)", false);
    }
}

async function deleteNotification(id) {
    try {
        const response = await fetch(NOTIFICATION_API + '/' + id, {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (response.ok) {
            allNotifications = allNotifications.filter(function (n) { return n.id !== id; });
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            showToast("Notification deleted", false);
        } else {
            allNotifications = allNotifications.filter(function (n) { return n.id !== id; });
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            showToast("Notification deleted (local)", false);
        }
    } catch (error) {
        console.error("Error deleting notification:", error);
        allNotifications = allNotifications.filter(function (n) { return n.id !== id; });
        renderNotifications();
        updateStats();
        updateSidebarBadges();
        showToast("Notification deleted (local)", false);
    }
}

async function deleteAllNotifications() {
    if (!isAdmin()) {
        showToast("You don't have permission to delete all notifications", true);
        return;
    }

    try {
        const response = await fetch(NOTIFICATION_API + '/all', {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (response.ok) {
            allNotifications = [];
            renderNotifications();
            updateStats();
            updateSidebarBadges();
            closeModal();
            showToast("All notifications deleted", false);
        } else {
            closeModal();
            showToast("Failed to delete notifications", true);
        }
    } catch (error) {
        console.error("Error deleting all notifications:", error);
        closeModal();
        showToast("Connection error", true);
    }
}

function getTargetPage(notification) {
    const type = notification.type || '';
    const title = (notification.title || '').toLowerCase();
    const message = (notification.message || '').toLowerCase();

    if (type === 'blood_request' || type === 'request_approved' || type === 'request_rejected') {
        return 'requests.html';
    }
    if (type === 'low_stock') {
        return 'inventory.html';
    }
    if (type === 'appointment_reminder') {
        return 'appointments.html';
    }
    if (title.includes('donor') || message.includes('donor')) {
        return 'donors.html';
    }

    return 'dashboard.html';
}

function handleNotificationClick(id) {
    let notification = null;
    for (var i = 0; i < allNotifications.length; i++) {
        if (allNotifications[i].id === id) {
            notification = allNotifications[i];
            break;
        }
    }

    if (!notification) return;

    if (!notification.isRead) {
        markAsRead(id);
    }

    showNotificationDetail(notification);
}

function showNotificationDetail(notification) {
    currentDetailNotification = notification;
    const detailBody = document.getElementById('detailBody');
    if (!detailBody) return;

    let iconClass = 'info';
    let icon = 'fa-circle-info';

    if (notification.type === 'blood_request' || notification.type === 'request_approved' || notification.type === 'request_rejected') {
        iconClass = 'warning';
        icon = 'fa-triangle-exclamation';
    } else if (notification.type === 'low_stock') {
        iconClass = 'danger';
        icon = 'fa-circle-exclamation';
    } else if (notification.type === 'appointment_reminder') {
        iconClass = 'info';
        icon = 'fa-calendar-check';
    }

    const isReadStatus = notification.isRead ? 'Read' : 'Unread';
    const readBadgeClass = notification.isRead ? 'read' : 'unread';
    const readBadgeText = notification.isRead ? 'Read' : 'Unread';

    const html = '<div class="detail-content">' +
        '<div class="detail-icon">' +
        '<div class="notif-icon ' + iconClass + '">' +
        '<i class="fa-solid ' + icon + '"></i>' +
        '</div>' +
        '</div>' +
        '<div class="detail-title">' +
        '<h4>' + escapeHtml(notification.title) + '</h4>' +
        '<span class="detail-badge ' + readBadgeClass + '"><i class="fa-regular fa-envelope' + (notification.isRead ? '-open' : '') + '"></i> ' + readBadgeText + '</span>' +
        '</div>' +
        '<div class="detail-message">' +
        '<p>' + escapeHtml(notification.message) + '</p>' +
        '</div>' +
        '<div class="detail-footer">' +
        '<span><i class="fa-regular fa-clock"></i> ' + formatDateTime(notification.createdAt) + '</span>' +
        '<span><i class="fa-regular fa-circle-' + (notification.isRead ? 'check' : 'dot-circle') + '"></i> ' + isReadStatus + '</span>' +
        '</div>' +
        '</div>';

    detailBody.innerHTML = html;

    const detailModal = document.getElementById('detailModal');
    if (detailModal) detailModal.classList.add('show');
}

function closeDetailModal() {
    const detailModal = document.getElementById('detailModal');
    if (detailModal) detailModal.classList.remove('show');
    currentDetailNotification = null;
}

function goToLink() {
    if (currentDetailNotification) {
        const targetPage = getTargetPage(currentDetailNotification);
        window.location.href = targetPage;
    }
    closeDetailModal();
}

function openDeleteModal() {
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) deleteModal.classList.add('show');
}

function closeModal() {
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) deleteModal.classList.remove('show');
}

function initFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    for (var i = 0; i < buttons.length; i++) {
        buttons[i].addEventListener('click', function () {
            const btns = document.querySelectorAll('.filter-btn');
            for (var j = 0; j < btns.length; j++) {
                btns[j].classList.remove('active');
            }
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            renderNotifications();
        });
    }
}

function startAutoRefresh() {
    if (badgeInterval) clearInterval(badgeInterval);
    badgeInterval = setInterval(function () {
        loadNotifications();
    }, 30000);
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    if (sidebar) {
        sidebar.classList.toggle('closed');
        if (overlay) overlay.classList.toggle('active');
        localStorage.setItem('sidebar', sidebar.classList.contains('closed') ? 'closed' : 'open');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('avatar');
    localStorage.removeItem('lastLogin');
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', function () {
    console.log("Notifications page loaded");

    loadUserData();
    loadNotifications();
    initFilters();
    startAutoRefresh();

    const confirmBtn = document.getElementById('confirmDeleteBtn');
    if (confirmBtn) {
        confirmBtn.onclick = deleteAllNotifications;
    }

    const toggleBtn = document.getElementById('toggleSidebar');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');

    if (toggleBtn && sidebar) {
        if (localStorage.getItem('sidebar') === 'closed') {
            sidebar.classList.add('closed');
            if (overlay) overlay.classList.add('active');
        }
        toggleBtn.onclick = toggleSidebar;
    }

    if (overlay) {
        overlay.onclick = function () {
            if (sidebar) sidebar.classList.add('closed');
            overlay.classList.remove('active');
            localStorage.setItem('sidebar', 'closed');
        };
    }
});