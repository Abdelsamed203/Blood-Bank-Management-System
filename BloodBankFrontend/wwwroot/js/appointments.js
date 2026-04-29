// ========================================
// APPOINTMENTS PAGE SCRIPT - WITH AUTO BLOOD TYPE
// ========================================

// ========================================
// API CONFIGURATION
// ========================================
const APPOINTMENTS_API = "https://localhost:7074/api/Appointments";
const DONOR_API = "https://localhost:7074/api/Donor";

// ========================================
// GLOBAL VARIABLES
// ========================================
let allAppointments = [];
let currentDonors = [];
let currentFilter = "all";
let currentSearch = "";
let currentDateFilter = "";
let currentPage = 1;
const itemsPerPage = 10;
let currentView = "list";
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let selectedAppointment = null;
let select2Initialized = false;

// ========================================
// ROLE PERMISSIONS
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

function canEditAppointmentStatus() {
    return hasRole(['Admin', 'Doctor']);
}

function isAdmin() {
    return hasRole(['Admin']);
}

function isLoggedIn() {
    return getToken() !== null;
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
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(time) {
    if (!time) return '-';
    return time;
}

function getBloodTypeColor(bloodType) {
    if (!bloodType) return '#a855f7';
    if (bloodType === 'A+' || bloodType === 'A-') return '#c084fc';
    if (bloodType === 'B+' || bloodType === 'B-') return '#22d3ee';
    if (bloodType === 'O+' || bloodType === 'O-') return '#4ade80';
    if (bloodType === 'AB+' || bloodType === 'AB-') return '#fbbf24';
    return '#a855f7';
}

function getStatusBadge(status) {
    const classes = {
        'pending': 'status-pending',
        'confirmed': 'status-confirmed',
        'completed': 'status-completed',
        'cancelled': 'status-cancelled'
    };
    const texts = {
        'pending': 'Pending',
        'confirmed': 'Confirmed',
        'completed': 'Completed',
        'cancelled': 'Cancelled'
    };
    return `<span class="appointment-status ${classes[status]}">${texts[status]}</span>`;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// BLOOD TYPE COLOR FUNCTION
// ========================================

function getBloodColor(bloodType) {
    switch (bloodType) {
        case 'A+': case 'A-': return '#c084fc';
        case 'B+': case 'B-': return '#22d3ee';
        case 'O+': case 'O-': return '#4ade80';
        case 'AB+': case 'AB-': return '#fbbf24';
        default: return '#a855f7';
    }
}

// ========================================
// LOAD DONORS FROM API
// ========================================

async function loadDonors() {
    try {
        const response = await fetch(DONOR_API + "?page=1&pageSize=1000", {
            method: 'GET',
            headers: authHeaders()
        });
        if (response.ok) {
            currentDonors = await response.json();
            console.log(`✅ Loaded ${currentDonors.length} donors`);
            populateDonorSelect();
        }
    } catch (error) {
        console.error("Error loading donors:", error);
    }
}

function populateDonorSelect() {
    const select = document.getElementById('appointmentDonorId');
    if (!select) return;

    const currentValue = select.value;

    let options = '<option value="">-- Select Donor --</option>';
    for (let i = 0; i < currentDonors.length; i++) {
        const donor = currentDonors[i];
        const donorInfo = `${escapeHtml(donor.name)} (${donor.bloodType || '??'}) - ${donor.phone || 'no phone'}`;
        options += `<option value="${donor.id}">${donorInfo}</option>`;
    }
    select.innerHTML = options;

    if (currentValue) select.value = currentValue;

    if (typeof $ !== 'undefined' && $.fn.select2) {
        if (select2Initialized) {
            $(select).select2('destroy');
        }

        $(select).select2({
            placeholder: "🔍 Search donor by name, blood type, phone...",
            allowClear: true,
            width: '100%',
            dropdownParent: $('#addAppointmentModal'),
            language: {
                noResults: function () {
                    return "❌ No donor found. <a href='donors.html' style='color:#a855f7; text-decoration:underline;'>Click here to add new donor</a>";
                },
                searching: function () {
                    return "🔍 Searching...";
                }
            },
            templateResult: formatDonorResult,
            templateSelection: formatDonorSelection
        });

        select2Initialized = true;
    }
}

function formatDonorResult(donor) {
    if (!donor.id) return donor.text;

    const donorData = currentDonors.find(d => d.id == donor.id);
    if (!donorData) return donor.text;

    const bloodType = donorData.bloodType || '??';
    const bloodColor = getBloodColor(bloodType);

    const $result = $(
        `<div style="display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 8px 0;">
            <div>
                <div style="font-size: 16px; font-weight: 700; color: #a855f7;">${escapeHtml(donorData.name)}</div>
                <div style="display: flex; gap: 15px; margin-top: 6px; flex-wrap: wrap;">
                    <span style="font-size: 13px; font-weight: 600; color: ${bloodColor}; background: ${bloodColor}20; padding: 3px 10px; border-radius: 20px;">🩸 ${bloodType}</span>
                    <span style="font-size: 13px; color: #a0a0c0;">📞 ${donorData.phone || 'no phone'}</span>
                </div>
                <div style="font-size: 11px; color: #6c757d; margin-top: 4px;">✉️ ${donorData.email || 'no email'}</div>
            </div>
            <div style="font-size: 11px; color: #a0a0c0;">ID: ${donorData.id}</div>
        </div>`
    );
    return $result;
}

function formatDonorSelection(donor) {
    if (!donor.id) return donor.text;

    const donorData = currentDonors.find(d => d.id == donor.id);
    if (!donorData) return donor.text;

    // ✅ تحديث فصيلة الدم تلقائياً عند اختيار المتبرع
    setTimeout(() => {
        const bloodTypeInput = document.getElementById('appointmentBloodType');
        if (bloodTypeInput && donorData.bloodType) {
            bloodTypeInput.value = donorData.bloodType;
            const bloodColor = getBloodColor(donorData.bloodType);
            bloodTypeInput.style.borderColor = bloodColor;
            bloodTypeInput.style.backgroundColor = `${bloodColor}15`;

            // إشعار visual بأن الفصيلة تم تعبئتها تلقائياً
            bloodTypeInput.style.transform = 'scale(1.02)';
            setTimeout(() => {
                bloodTypeInput.style.transform = '';
            }, 200);
        }
    }, 50);

    return `${escapeHtml(donorData.name)} (${donorData.bloodType || '??'})`;
}

// ========================================
// APPOINTMENTS CRUD WITH API
// ========================================

async function loadAppointments() {
    try {
        const response = await fetch(APPOINTMENTS_API, {
            method: 'GET',
            headers: authHeaders()
        });

        if (response.ok) {
            allAppointments = await response.json();
            console.log("✅ Appointments loaded:", allAppointments.length);
            updateStats();
            renderCalendar();
            renderAppointments();
        } else {
            showToast("Failed to load appointments", true);
        }
    } catch (error) {
        console.error("Error loading appointments:", error);
        showToast("Connection error", true);
    }
}

async function createAppointment() {
    if (!isLoggedIn()) {
        showToast("Please login first", true);
        window.location.href = 'index.html';
        return;
    }

    const donorId = document.getElementById('appointmentDonorId').value;
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    const notes = document.getElementById('appointmentNotes').value;

    if (!donorId || donorId === "") {
        showToast('Please search and select a donor from the list', true);
        return;
    }

    const selectedDonor = currentDonors.find(d => d.id == donorId);
    if (!selectedDonor) {
        showToast('Selected donor not found in system', true);
        return;
    }

    // ✅ جلب فصيلة الدم من بيانات المتبرع (وليس من الإدخال)
    const bloodType = selectedDonor.bloodType;
    if (!bloodType) {
        showToast('Donor does not have a blood type assigned. Please update donor info first.', true);
        return;
    }

    if (!date || !time) {
        showToast('Please fill date and time', true);
        return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (date < today) {
        showToast('Appointment date cannot be in the past', true);
        return;
    }

    try {
        const response = await fetch(APPOINTMENTS_API, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({
                donorId: parseInt(donorId),
                bloodType: bloodType,
                appointmentDate: date,
                time: time,
                notes: notes
            })
        });

        if (response.ok) {
            await loadAppointments();
            closeAddAppointmentModal();
            showToast(`✅ Appointment scheduled for ${selectedDonor.name}`, false);
        } else {
            const error = await response.json();
            showToast(error.message || 'Failed to schedule appointment', true);
        }
    } catch (error) {
        console.error("Error creating appointment:", error);
        showToast('Connection error', true);
    }
}

async function updateAppointmentStatus(id, status) {
    if (!canEditAppointmentStatus()) {
        showToast("You don't have permission to change appointment status", true);
        return;
    }

    try {
        const appointment = allAppointments.find(a => a.id === id);
        const donorName = appointment?.donor?.name || appointment?.donorName || 'Donor';

        let confirmMessage = '';
        let actionName = '';

        if (status === 'confirm') {
            confirmMessage = `✅ Are you sure you want to CONFIRM this appointment for ${donorName}? An email notification will be sent.`;
            actionName = 'confirmed';
        } else if (status === 'complete') {
            confirmMessage = `🏁 Are you sure you want to mark this appointment as COMPLETED for ${donorName}?`;
            actionName = 'completed';
        } else if (status === 'cancel') {
            confirmMessage = `❌ Are you sure you want to CANCEL this appointment for ${donorName}? An email notification will be sent.`;
            actionName = 'cancelled';
        } else {
            return;
        }

        if (!confirm(confirmMessage)) return;

        let url = `${APPOINTMENTS_API}/${id}/${status}`;
        const response = await fetch(url, {
            method: 'PUT',
            headers: authHeaders()
        });

        if (response.ok) {
            await loadAppointments();
            closeDetailModal();
            showToast(`✅ Appointment ${actionName} successfully`, false);
        } else {
            const error = await response.json();
            showToast(error.message || `Failed to ${status} appointment`, true);
        }
    } catch (error) {
        console.error(`Error ${status} appointment:`, error);
        showToast('Connection error', true);
    }
}

async function deleteAppointment(id) {
    if (!isAdmin()) {
        showToast("Only Admin can delete appointments", true);
        return;
    }

    if (!confirm('⚠️ Are you sure you want to DELETE this appointment? This action cannot be undone.')) return;

    try {
        const response = await fetch(`${APPOINTMENTS_API}/${id}`, {
            method: 'DELETE',
            headers: authHeaders()
        });

        if (response.ok) {
            await loadAppointments();
            closeDetailModal();
            showToast('Appointment deleted successfully', false);
        } else {
            showToast('Failed to delete appointment', true);
        }
    } catch (error) {
        console.error("Error deleting appointment:", error);
        showToast('Connection error', true);
    }
}

function updateStats() {
    const total = allAppointments.length;
    const pending = allAppointments.filter(a => a.status === 'pending').length;
    const confirmed = allAppointments.filter(a => a.status === 'confirmed').length;
    const today = new Date().toISOString().split('T')[0];
    const todayCount = allAppointments.filter(a => {
        const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
        return appointmentDate === today;
    }).length;

    document.getElementById('totalAppointments').innerText = total;
    document.getElementById('pendingAppointments').innerText = pending;
    document.getElementById('confirmedAppointments').innerText = confirmed;
    document.getElementById('todayAppointments').innerText = todayCount;
}

function getFilteredAppointments() {
    let filtered = [...allAppointments];

    if (currentFilter !== 'all') {
        filtered = filtered.filter(a => a.status === currentFilter);
    }

    if (currentSearch) {
        const search = currentSearch.toLowerCase();
        filtered = filtered.filter(a => {
            const donorName = a.donor?.name || a.donorName || '';
            return donorName.toLowerCase().includes(search);
        });
    }

    if (currentDateFilter) {
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

        if (currentDateFilter === 'today') {
            filtered = filtered.filter(a => {
                const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
                return appointmentDate === today;
            });
        } else if (currentDateFilter === 'tomorrow') {
            filtered = filtered.filter(a => {
                const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
                return appointmentDate === tomorrow;
            });
        } else if (currentDateFilter === 'week') {
            const weekLater = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
            filtered = filtered.filter(a => {
                const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
                return appointmentDate >= today && appointmentDate <= weekLater;
            });
        } else if (currentDateFilter === 'month') {
            const monthLater = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
            filtered = filtered.filter(a => {
                const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
                return appointmentDate >= today && appointmentDate <= monthLater;
            });
        }
    }

    return filtered;
}

function renderAppointments() {
    const filtered = getFilteredAppointments();
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const pageData = filtered.slice(start, start + itemsPerPage);

    const container = document.getElementById('appointmentsList');
    if (!container) return;

    if (pageData.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fa-regular fa-calendar-xmark"></i><p>No appointments found</p></div>';
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    let html = '';
    for (let i = 0; i < pageData.length; i++) {
        const a = pageData[i];
        const donorName = a.donor?.name || a.donorName || 'Unknown';
        const bloodType = a.bloodType;
        const bloodColor = getBloodColor(bloodType);
        const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
        const donorInitial = donorName.charAt(0).toUpperCase();

        html += `
            <div class="appointment-item" onclick="showAppointmentDetail(${a.id})">
                <div class="appointment-info">
                    <div class="appointment-avatar">${donorInitial}</div>
                    <div class="appointment-details">
                        <div class="appointment-name">${escapeHtml(donorName)}</div>
                        <div class="appointment-blood" style="color: ${bloodColor}; font-weight: 600;">🩸 ${bloodType}</div>
                        <div class="appointment-time"><i class="fa-regular fa-calendar"></i> ${formatDate(appointmentDate)} at ${a.time}</div>
                    </div>
                </div>
                ${getStatusBadge(a.status)}
            </div>
        `;
    }
    container.innerHTML = html;

    let pagHtml = '';
    for (let i = 1; i <= totalPages; i++) {
        pagHtml += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    }
    document.getElementById('pagination').innerHTML = pagHtml;
}

function goToPage(page) {
    currentPage = page;
    renderAppointments();
}

function filterAppointments() {
    currentSearch = document.getElementById('searchInput').value;
    currentDateFilter = document.getElementById('dateFilter').value;
    currentPage = 1;
    renderAppointments();
}

// ========================================
// CALENDAR FUNCTIONS
// ========================================

function renderCalendar() {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDay = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const calendarGrid = document.getElementById('calendarGrid');
    if (!calendarGrid) return;

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('currentMonthYear').innerText = `${monthNames[currentMonth]} ${currentYear}`;

    let html = '<div class="calendar-day-header">Sun</div><div class="calendar-day-header">Mon</div><div class="calendar-day-header">Tue</div><div class="calendar-day-header">Wed</div><div class="calendar-day-header">Thu</div><div class="calendar-day-header">Fri</div><div class="calendar-day-header">Sat</div>';

    const todayStr = new Date().toISOString().split('T')[0];

    for (let i = 0; i < startDay; i++) {
        html += `<div class="calendar-day other-month"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const hasAppointments = allAppointments.filter(a => {
            const appointmentDate = new Date(a.appointmentDate).toISOString().split('T')[0];
            return appointmentDate === dateStr;
        }).length > 0;
        const isToday = dateStr === todayStr;

        html += `
            <div class="calendar-day ${isToday ? 'today' : ''} ${hasAppointments ? 'has-appointments' : ''}" onclick="selectDate('${dateStr}')">
                <div class="day-number">${day}</div>
                ${hasAppointments ? '<div class="appointment-indicator"><i class="fa-solid fa-circle"></i></div>' : ''}
            </div>
        `;
    }

    const totalDays = startDay + daysInMonth;
    const remainingCells = 42 - totalDays;
    for (let i = 0; i < remainingCells; i++) {
        html += `<div class="calendar-day other-month"></div>`;
    }

    calendarGrid.innerHTML = html;
}

function changeMonth(delta) {
    currentMonth += delta;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    } else if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    renderCalendar();
}

function selectDate(dateStr) {
    document.getElementById('appointmentDate').value = dateStr;
    openAddAppointmentModal();
}

function setView(view) {
    currentView = view;
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    if (view === 'list') {
        document.querySelector('.view-btn:first-child').classList.add('active');
    } else {
        document.querySelector('.view-btn:last-child').classList.add('active');
    }
}

// ========================================
// APPOINTMENT DETAIL & ACTIONS
// ========================================

function openAddAppointmentModal() {
    if (!isLoggedIn()) {
        showToast("Please login first", true);
        window.location.href = 'index.html';
        return;
    }

    if (currentDonors.length === 0) {
        showToast("No donors available. Please add donors first.", true);
        return;
    }

    if (!document.getElementById('appointmentDate').value) {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('appointmentDate').value = today;
    }
    document.getElementById('addAppointmentModal').classList.add('show');

    // Reset blood type field
    const bloodTypeInput = document.getElementById('appointmentBloodType');
    if (bloodTypeInput) {
        bloodTypeInput.value = '';
        bloodTypeInput.style.borderColor = '';
        bloodTypeInput.style.backgroundColor = '';
    }

    if (typeof $ !== 'undefined' && $.fn.select2 && select2Initialized) {
        setTimeout(() => {
            $('#appointmentDonorId').select2('open');
        }, 100);
    }
}

function closeAddAppointmentModal() {
    document.getElementById('addAppointmentModal').classList.remove('show');
    document.getElementById('appointmentDonorId').val('');
    document.getElementById('appointmentBloodType').value = '';
    document.getElementById('appointmentDate').value = '';
    document.getElementById('appointmentTime').value = '09:00';
    document.getElementById('appointmentNotes').value = '';

    if (typeof $ !== 'undefined' && $.fn.select2 && select2Initialized) {
        $('#appointmentDonorId').val('').trigger('change');
    }
}

function showAppointmentDetail(id) {
    const appointment = allAppointments.find(a => a.id === id);
    if (!appointment) return;

    selectedAppointment = appointment;
    const detailBody = document.getElementById('detailBody');
    if (!detailBody) return;

    const donorName = appointment.donor?.name || appointment.donorName || 'Unknown';
    const donorEmail = appointment.donor?.email || appointment.donorEmail || 'No email';
    const donorPhone = appointment.donor?.phone || appointment.donorPhone || 'No phone';
    const bloodType = appointment.bloodType;
    const bloodColor = getBloodColor(bloodType);
    const appointmentDate = new Date(appointment.appointmentDate).toISOString().split('T')[0];
    const canEdit = canEditAppointmentStatus();
    const canDelete = isAdmin();

    detailBody.innerHTML = `
        <div style="background: rgba(168,85,247,0.1); border-radius: 12px; padding: 15px; margin-bottom: 15px;">
            <h4 style="color: #a855f7; margin-bottom: 10px;">Donor Information</h4>
            <div class="detail-info-item"><strong>Name:</strong> ${escapeHtml(donorName)}</div>
            <div class="detail-info-item"><strong>Email:</strong> ${escapeHtml(donorEmail)}</div>
            <div class="detail-info-item"><strong>Phone:</strong> ${escapeHtml(donorPhone)}</div>
        </div>
        <div style="background: rgba(59,130,246,0.1); border-radius: 12px; padding: 15px; margin-bottom: 15px;">
            <h4 style="color: #3b82f6; margin-bottom: 10px;">Appointment Details</h4>
            <div class="detail-info-item"><strong>Blood Type:</strong> <span style="color: ${bloodColor}; font-weight: 600;">🩸 ${bloodType}</span></div>
            <div class="detail-info-item"><strong>Date:</strong> ${formatDate(appointmentDate)}</div>
            <div class="detail-info-item"><strong>Time:</strong> ${appointment.time}</div>
            <div class="detail-info-item"><strong>Status:</strong> ${getStatusBadge(appointment.status)}</div>
            ${appointment.notes ? `<div class="detail-info-item"><strong>Notes:</strong> ${escapeHtml(appointment.notes)}</div>` : ''}
            <div class="detail-info-item"><strong>Created:</strong> ${formatDate(appointment.createdAt)}</div>
        </div>
    `;

    document.getElementById('confirmActionBtn').style.display = 'none';
    document.getElementById('completeActionBtn').style.display = 'none';
    document.getElementById('cancelActionBtn').style.display = 'none';
    document.getElementById('deleteActionBtn').style.display = 'none';

    if (canEdit && appointment.status === 'pending') {
        document.getElementById('confirmActionBtn').style.display = 'inline-flex';
        document.getElementById('cancelActionBtn').style.display = 'inline-flex';
    } else if (canEdit && appointment.status === 'confirmed') {
        document.getElementById('completeActionBtn').style.display = 'inline-flex';
        document.getElementById('cancelActionBtn').style.display = 'inline-flex';
    }

    if (canDelete) {
        document.getElementById('deleteActionBtn').style.display = 'inline-flex';
    }

    document.getElementById('detailModal').classList.add('show');
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('show');
    selectedAppointment = null;
}

function confirmAppointment() {
    if (selectedAppointment) {
        updateAppointmentStatus(selectedAppointment.id, 'confirm');
    }
}

function completeAppointment() {
    if (selectedAppointment) {
        updateAppointmentStatus(selectedAppointment.id, 'complete');
    }
}

function cancelAppointment() {
    if (selectedAppointment) {
        updateAppointmentStatus(selectedAppointment.id, 'cancel');
    }
}

function deleteAppointmentAction() {
    if (selectedAppointment) {
        deleteAppointment(selectedAppointment.id);
    }
}

// ========================================
// SIDEBAR BADGES
// ========================================

async function updateSidebarBadges() {
    try {
        const donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1", { headers: authHeaders() });
        if (donorsRes.ok) {
            const totalCount = donorsRes.headers.get('X-Total-Count');
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = totalCount || '0';
        }

        const requestsRes = await fetch('https://localhost:7074/api/Request?page=1&pageSize=200', { headers: authHeaders() });
        if (requestsRes.ok) {
            const requests = await requestsRes.json();
            const pending = requests.filter(r => r.status === 'Pending').length;
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
        }

        const notifRes = await fetch('https://localhost:7074/api/Notification/unread', { headers: authHeaders() });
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
        }
    } catch (error) {
        console.error("Error updating badges:", error);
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

document.addEventListener('DOMContentLoaded', async () => {
    console.log("📅 Appointments page loaded");

    if (!isLoggedIn()) {
        showToast("Please login to access appointments", true);
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
        return;
    }

    await loadDonors();
    await loadAppointments();
    await updateSidebarBadges();

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.status;
            currentPage = 1;
            renderAppointments();
        });
    });

    const toggleBtn = document.getElementById('toggleSidebar');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('overlay');

    if (toggleBtn && sidebar) {
        if (localStorage.getItem('sidebar') === 'closed') {
            sidebar.classList.add('closed');
            if (overlay) overlay.classList.add('active');
        }
        toggleBtn.onclick = () => {
            sidebar.classList.toggle('closed');
            if (overlay) overlay.classList.toggle('active');
            localStorage.setItem('sidebar', sidebar.classList.contains('closed') ? 'closed' : 'open');
        };
    }

    if (overlay) {
        overlay.onclick = () => {
            sidebar.classList.add('closed');
            overlay.classList.remove('active');
            localStorage.setItem('sidebar', 'closed');
        };
    }
});