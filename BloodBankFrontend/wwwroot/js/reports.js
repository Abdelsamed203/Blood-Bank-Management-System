// ========================================
// REPORTS PAGE SCRIPT - FULL VERSION WITH HOSPITAL FIX
// ========================================

const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const INVENTORY_API = "https://localhost:7074/api/BloodUnit";
const NOTIFICATION_API = "https://localhost:7074/api/Notification";

let donationsChart = null;
let bloodTypeChart = null;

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
    var existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<i class="fa-solid ' + (isError ? 'fa-circle-exclamation' : 'fa-circle-check') + '"></i> ' + message;
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    if (!dateString) return '-';
    var date = new Date(dateString);
    return date.toLocaleDateString('en-US');
}

function getCurrentUserName() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);
            return user.name || "Admin";
        } catch (e) { }
    }
    return "Admin";
}

function loadUserData() {
    var savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            var user = JSON.parse(savedUser);
            var userName = document.getElementById('userName');
            var userEmail = document.getElementById('userEmail');
            var userAvatar = document.getElementById('userAvatar');

            if (userName) userName.innerText = user.name || 'Admin';
            if (userEmail) userEmail.innerText = user.email || 'admin@bbms.com';
            if (userAvatar) userAvatar.innerText = (user.name || 'A').charAt(0).toUpperCase();
        } catch (e) { }
    }
}

// ========================================
// UPDATE SIDEBAR BADGES (GET ALL DATA)
// ========================================

async function updateSidebarBadges() {
    try {
        // جلب كل المتبرعين
        var donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1000", { headers: authHeaders() });
        if (donorsRes.ok) {
            var donors = await donorsRes.json();
            var donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = donors.length;
            console.log(`✅ Donors badge updated: ${donors.length}`);
        }

        // جلب كل الطلبات
        var requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=1000", { headers: authHeaders() });
        if (requestsRes.ok) {
            var requests = await requestsRes.json();
            var pending = 0;
            for (var i = 0; i < requests.length; i++) {
                if (requests[i].status === "Pending") pending++;
            }
            var requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
            console.log(`✅ Requests badge updated: ${pending} pending out of ${requests.length}`);
        }

        var notifRes = await fetch(NOTIFICATION_API + '/unread', { headers: authHeaders() });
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
        }
    } catch (error) {
        console.error("Error updating badges:", error);
    }
}

// ========================================
// LOAD ALL DATA FROM APIs
// ========================================

async function loadDonorsData() {
    try {
        var response = await fetch(DONOR_API + "?page=1&pageSize=1000", { headers: authHeaders() });
        if (response.ok) {
            var donors = await response.json();
            var totalDonorsEl = document.getElementById('totalDonorsReport');
            if (totalDonorsEl) totalDonorsEl.innerText = donors.length;
            console.log(`✅ Donors loaded: ${donors.length} donors`);
            return donors;
        }
    } catch (error) {
        console.error("Error loading donors:", error);
    }
    return [];
}

async function loadRequestsData() {
    try {
        var response = await fetch(REQUEST_API + "?page=1&pageSize=1000", { headers: authHeaders() });
        if (response.ok) {
            var requests = await response.json();
            var totalRequestsEl = document.getElementById('totalRequestsReport');
            if (totalRequestsEl) totalRequestsEl.innerText = requests.length;

            // طباعة بيانات أول طلب للفحص (في Console)
            if (requests.length > 0) {
                console.log("Sample request data:", requests[0]);
            }

            console.log(`✅ Requests loaded: ${requests.length} requests`);
            return requests;
        }
    } catch (error) {
        console.error("Error loading requests:", error);
    }
    return [];
}

async function loadInventoryData() {
    try {
        var response = await fetch(INVENTORY_API + "?page=1&pageSize=1000", { headers: authHeaders() });
        if (response.ok) {
            var units = await response.json();
            var total = 0;
            for (var i = 0; i < units.length; i++) {
                total = total + (units[i].quantity || 0);
            }
            var totalUnitsEl = document.getElementById('totalUnitsReport');
            var totalRevenueEl = document.getElementById('totalRevenueReport');

            if (totalUnitsEl) totalUnitsEl.innerText = total;
            if (totalRevenueEl) totalRevenueEl.innerText = '$' + (total * 50).toLocaleString();

            console.log("Inventory data loaded:", units.length, "types, total units:", total);
            return units;
        }
    } catch (error) {
        console.error("Error loading inventory:", error);
    }
    return [];
}

// ========================================
// CHARTS
// ========================================

function initDonationsChart(donors) {
    var ctx = document.getElementById('donationsChart');
    if (!ctx) return;

    if (donationsChart) donationsChart.destroy();

    var monthlyData = [12, 19, 15, 17, 14, 18, 22, 25, 20, 23, 28, 30];

    donationsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [{
                label: 'Donations',
                data: monthlyData,
                backgroundColor: 'rgba(168, 85, 247, 0.6)',
                borderColor: '#a855f7',
                borderWidth: 2,
                borderRadius: 8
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
                    bodyColor: '#fff'
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(168, 85, 247, 0.1)' },
                    ticks: { color: '#a0a0c0' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#a0a0c0' }
                }
            }
        }
    });
}

function initBloodTypeChart(units) {
    var ctx = document.getElementById('bloodTypeChart');
    if (!ctx) return;

    if (bloodTypeChart) bloodTypeChart.destroy();

    console.log("BloodTypeChart - Units data:", units);

    if (!units || units.length === 0) {
        bloodTypeChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['No Data'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#a0a0c0'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { position: 'bottom', labels: { color: '#a0a0c0' } }
                }
            }
        });
        return;
    }

    var bloodTypeCount = {};
    var totalUnits = 0;

    for (var i = 0; i < units.length; i++) {
        var bloodType = units[i].bloodType;
        var quantity = units[i].quantity || 0;

        if (bloodType && quantity > 0) {
            bloodTypeCount[bloodType] = (bloodTypeCount[bloodType] || 0) + quantity;
            totalUnits += quantity;
        }
    }

    var labels = Object.keys(bloodTypeCount);
    var data = Object.values(bloodTypeCount);
    var colors = ['#a855f7', '#06b6d4', '#22c55e', '#f59e0b', '#ff2d6f', '#3b82f6', '#14b8a6', '#6366f1'];

    if (labels.length === 0) {
        bloodTypeChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['No Valid Data'],
                datasets: [{ data: [1], backgroundColor: ['#a0a0c0'], borderWidth: 0 }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: { legend: { position: 'bottom', labels: { color: '#a0a0c0' } } }
            }
        });
        return;
    }

    bloodTypeChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, labels.length),
                borderWidth: 2,
                borderColor: '#120c2c'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#a0a0c0', font: { size: 11 }, padding: 10 }
                },
                tooltip: {
                    backgroundColor: '#1a0a40',
                    titleColor: '#a855f7',
                    bodyColor: '#fff',
                    callbacks: {
                        label: function (context) {
                            var label = context.label || '';
                            var value = context.raw || 0;
                            var percentage = totalUnits > 0 ? ((value / totalUnits) * 100).toFixed(1) : 0;
                            return label + ': ' + value + ' units (' + percentage + '%)';
                        }
                    }
                }
            }
        }
    });

    console.log("Chart created with", labels.length, "blood types, total units:", totalUnits);
}

// ========================================
// EXPORT FUNCTIONS
// ========================================

function exportToExcel() {
    var reportType = document.getElementById('reportType').value;
    var tableBody = document.getElementById('reportTableBody');

    if (!tableBody) {
        showToast("Table not found", true);
        return;
    }

    var hasData = false;
    var rows = tableBody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
        var rowText = rows[i].innerText;
        if (rowText && !rowText.includes('Loading') && !rowText.includes('No data') && rowText.trim().length > 0) {
            hasData = true;
            break;
        }
    }

    if (!hasData) {
        showToast("No data to export. Please generate a report first.", true);
        return;
    }

    var headers = [];
    var headerCells = document.querySelectorAll('#reportTable thead tr th');
    for (var i = 0; i < headerCells.length; i++) {
        headers.push(headerCells[i].innerText);
    }

    var wsData = [headers];
    var bodyRows = tableBody.querySelectorAll('tr');
    for (var i = 0; i < bodyRows.length; i++) {
        var rowData = [];
        var cells = bodyRows[i].querySelectorAll('td');
        for (var j = 0; j < cells.length; j++) {
            rowData.push(cells[j].innerText);
        }
        if (rowData.length > 0 && !rowData[0].includes('No data') && !rowData[0].includes('Loading')) {
            wsData.push(rowData);
        }
    }

    var ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [];
    for (var i = 0; i < headers.length; i++) {
        ws['!cols'].push({ wch: 20 });
    }

    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportType);

    var fileName = reportType + '_report_' + new Date().toISOString().slice(0, 19).replace(/:/g, '-') + '.xlsx';
    XLSX.writeFile(wb, fileName);

    showToast("Excel exported successfully", false);
}

function exportToPDF() {
    var reportType = document.getElementById('reportType').value;
    var tableBody = document.getElementById('reportTableBody');

    var hasData = false;
    var rows = tableBody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
        var rowText = rows[i].innerText;
        if (rowText && !rowText.includes('Loading') && !rowText.includes('No data') && rowText.trim().length > 0) {
            hasData = true;
            break;
        }
    }

    if (!hasData) {
        showToast("No data to export. Please generate a report first.", true);
        return;
    }

    var title = reportType.charAt(0).toUpperCase() + reportType.slice(1) + " Report";
    var date = new Date().toLocaleDateString();
    var userName = getCurrentUserName();

    var table = document.getElementById('reportTable');
    var cloneTable = table.cloneNode(true);

    cloneTable.style.width = '100%';
    cloneTable.style.borderCollapse = 'collapse';

    var cells = cloneTable.querySelectorAll('th, td');
    for (var i = 0; i < cells.length; i++) {
        cells[i].style.border = '1px solid #ddd';
        cells[i].style.padding = '8px';
        cells[i].style.textAlign = 'left';
    }

    var headers = cloneTable.querySelectorAll('th');
    for (var i = 0; i < headers.length; i++) {
        headers[i].style.backgroundColor = '#a855f7';
        headers[i].style.color = 'white';
    }

    var printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>${title} - BBMS</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    margin: 40px;
                    direction: ltr;
                }
                h1 {
                    color: #a855f7;
                    text-align: center;
                    margin-bottom: 10px;
                }
                .report-date {
                    text-align: center;
                    color: #666;
                    margin-bottom: 30px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                }
                th, td {
                    border: 1px solid #ddd;
                    padding: 10px;
                    text-align: left;
                }
                th {
                    background-color: #a855f7;
                    color: white;
                }
                tr:nth-child(even) {
                    background-color: #f9f9f9;
                }
                .footer {
                    margin-top: 30px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                }
                @media print {
                    body {
                        margin: 0;
                        padding: 20px;
                    }
                }
            </style>
        </head>
        <body>
            <h1>${title}</h1>
            <div class="report-date">Generated on: ${date}</div>
            ${cloneTable.outerHTML}
            <div class="footer">
                BBMS - Blood Bank Management System<br>
                Generated by: ${userName}
            </div>
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="window.print();" style="background: #a855f7; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">
                    🖨️ Print / Save as PDF
                </button>
                <button onclick="window.close();" style="background: #666; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; margin-left: 10px;">
                    Close
                </button>
            </div>
            <script>
                setTimeout(function() {
                    window.print();
                }, 500);
            <\/script>
        </body>
        </html>
    `);
    printWindow.document.close();

    showToast("PDF preview opened. Use 'Save as PDF' from print dialog.", false);
}

// ========================================
// REPORT ACTIONS
// ========================================

function generateReport() {
    var reportType = document.getElementById('reportType').value;
    var format = document.getElementById('reportFormat').value;

    showToast("Generating " + reportType + " report...", false);

    loadReportTable().then(function () {
        if (format === 'pdf') {
            setTimeout(exportToPDF, 500);
        } else if (format === 'excel') {
            setTimeout(exportToExcel, 500);
        }
    }).catch(function (error) {
        console.error("Error generating report:", error);
        showToast("Failed to generate report", true);
    });
}

function applyFilters() {
    var reportType = document.getElementById('reportType').value;
    var dateRange = document.getElementById('dateRange').value;
    showToast("Filters applied: " + reportType + " - " + dateRange, false);
    loadReportTable();
}

// ========================================
// LOAD REPORT TABLE - WITH ALL DATA AND HOSPITAL FIX
// ========================================

async function loadReportTable() {
    var tbody = document.getElementById('reportTableBody');
    var thead = document.querySelector('#reportTable thead');
    if (!tbody) return;

    var reportType = document.getElementById('reportType').value;
    console.log("Loading report for type:", reportType);

    if (reportType === 'donors') {
        thead.innerHTML = `
            <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Blood Type</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Donations</th>
                <th>Status</th>
            </tr>
        `;

        var donors = await loadDonorsData();
        if (donors && donors.length > 0) {
            var html = '';
            for (var i = 0; i < donors.length; i++) {
                html += '<td>' +
                    '<td>' + donors[i].id + '</td>' +
                    '<td><strong>' + escapeHtml(donors[i].name) + '</strong></td>' +
                    '<td><span style="color:#a855f7; font-weight:bold;">' + (donors[i].bloodType || '-') + '</span></td>' +
                    '<td>' + (donors[i].phone || '-') + '</td>' +
                    '<td>' + (donors[i].email || '-') + '</td>' +
                    '<td>' + (donors[i].donationsCount || 0) + '</td>' +
                    '<td><span class="status-active">Active</span></td>' +
                    '</tr>';
            }
            tbody.innerHTML = html;
            console.log(`✅ Donors table loaded with ${donors.length} records`);
        } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:40px;">📭 No donors found<\/td><\/tr>';
        }
    }
    else if (reportType === 'requests') {
        thead.innerHTML = `
            <tr>
                <th>ID</th>
                <th>Patient Name</th>
                <th>Blood Type</th>
                <th>Quantity</th>
                <th>Hospital</th>
                <th>Date</th>
                <th>Status</th>
            </tr>
        `;

        var requests = await loadRequestsData();
        if (requests && requests.length > 0) {
            var html = '';
            for (var i = 0; i < requests.length; i++) {
                var statusClass = '';
                var statusText = '';
                if (requests[i].status === 'Approved') {
                    statusClass = 'status-approved';
                    statusText = 'Approved';
                } else if (requests[i].status === 'Pending') {
                    statusClass = 'status-pending';
                    statusText = 'Pending';
                } else {
                    statusClass = 'status-rejected';
                    statusText = 'Rejected';
                }

                // جلب اسم المستشفى من الحقول المختلفة
                var hospitalName = requests[i].hospital ||
                    requests[i].Hospital ||
                    requests[i].hospitalName ||
                    requests[i].HospitalName ||
                    requests[i].hospital_name ||
                    '-';

                // جلب اسم المريض من الحقول المختلفة
                var patientName = requests[i].patientName ||
                    requests[i].PatientName ||
                    requests[i].patient_name ||
                    '-';

                // جلب فصيلة الدم
                var bloodType = requests[i].bloodType ||
                    requests[i].BloodType ||
                    '-';

                // جلب الكمية
                var quantity = requests[i].quantity ||
                    requests[i].Quantity ||
                    0;

                // جلب التاريخ
                var requestDate = requests[i].requestDate ||
                    requests[i].RequestDate ||
                    requests[i].date ||
                    null;

                html += '<tr>' +
                    '<td>' + requests[i].id + '</td>' +
                    '<td><strong>' + escapeHtml(patientName) + '</strong></td>' +
                    '<td><span style="color:#a855f7; font-weight:bold;">' + bloodType + '</span></td>' +
                    '<td><strong style="color:#22c55e;">' + quantity + '</strong></td>' +
                    '<td>' + escapeHtml(hospitalName) + '</td>' +
                    '<td>' + formatDate(requestDate) + '</td>' +
                    '<td><span class="' + statusClass + '">' + statusText + '</span></td>' +
                    '</tr>';
            }
            tbody.innerHTML = html;
            console.log(`✅ Requests table loaded with ${requests.length} records`);
        } else {
            tbody.innerHTML = '<td><td colspan="7" style="text-align:center; padding:40px;">📭 No requests found<\/td><\/tr>';
        }
    }
    else if (reportType === 'inventory') {
        thead.innerHTML = `
            <tr>
                <th>ID</th>
                <th>Blood Type</th>
                <th>Quantity (Units)</th>
                <th>Last Updated</th>
                <th>Status</th>
            </tr>
        `;

        var units = await loadInventoryData();
        if (units && units.length > 0) {
            var html = '';
            for (var i = 0; i < units.length; i++) {
                var quantityClass = (units[i].quantity < 10) ? 'quantity-low' : ((units[i].quantity < 30) ? 'quantity-medium' : 'quantity-high');
                var status = (units[i].quantity === 0) ? 'Out of Stock' : ((units[i].quantity < 10) ? 'Low Stock' : 'In Stock');
                html += '<td>' +
                    '<td>' + units[i].id + '</td>' +
                    '<td><span style="color:#a855f7; font-weight:bold; font-size:16px;">' + units[i].bloodType + '</span></td>' +
                    '<td><strong class="' + quantityClass + '" style="font-size:18px;">' + units[i].quantity + '</strong></td>' +
                    '<td>' + formatDate(units[i].lastUpdated) + '</td>' +
                    '<td><span class="status-' + (units[i].quantity === 0 ? 'rejected' : (units[i].quantity < 10 ? 'pending' : 'active')) + '">' + status + '</span></td>' +
                    '</tr>';
            }
            tbody.innerHTML = html;
            console.log(`✅ Inventory table loaded with ${units.length} records`);
        } else {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:40px;">📭 No inventory found<\/td><\/tr>';
        }
    }
    else if (reportType === 'financial') {
        thead.innerHTML = `
            <tr>
                <th>ID</th>
                <th>Transaction</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Type</th>
            </tr>
        `;

        var donors = await loadDonorsData();
        var requests = await loadRequestsData();
        var units = await loadInventoryData();

        var totalUnits = 0;
        for (var i = 0; i < units.length; i++) {
            totalUnits += (units[i].quantity || 0);
        }

        var html = '';
        html += '<tr><td>1</td><td><strong>Blood Donations Value</strong></td><td style="color:#22c55e; font-weight:bold;">$' + (donors.length * 500).toLocaleString() + '</td><td>' + new Date().toLocaleDateString() + '</td><td><span class="status-active">Income</span></td></tr>';
        html += '<tr><td>2</td><td><strong>Request Processing Fees</strong></td><td style="color:#22c55e; font-weight:bold;">$' + (requests.length * 200).toLocaleString() + '</td><td>' + new Date().toLocaleDateString() + '</td><td><span class="status-active">Income</span></td></tr>';
        html += '<tr><td>3</td><td><strong>Operational Costs</strong></td><td style="color:#ff2d6f; font-weight:bold;">$2,500</span></td><td>' + new Date().toLocaleDateString() + '</td><td><span class="status-rejected">Expense</span></td></tr>';
        html += '<tr style="background:rgba(168,85,247,0.1);"><td colspan="2"><strong>NET REVENUE</strong></td><td style="color:#22c55e; font-weight:bold; font-size:18px;"><strong>$' + ((donors.length * 500) + (requests.length * 200) - 2500).toLocaleString() + '</strong></td><td colspan="2">NonNulled ';

        tbody.innerHTML = html;
        console.log(`✅ Financial report loaded with ${donors.length} donors and ${requests.length} requests`);
    }
}

// ========================================
// UPDATE STATS CARDS
// ========================================

async function updateStatsCards() {
    var donors = await loadDonorsData();
    var requests = await loadRequestsData();
    var units = await loadInventoryData();

    document.getElementById('totalDonorsReport').innerText = donors.length;
    document.getElementById('totalRequestsReport').innerText = requests.length;
}

// ========================================
// LOGOUT
// ========================================

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', async function () {
    console.log("Reports page loaded");
    loadUserData();
    updateSidebarBadges();

    var donors = await loadDonorsData();
    var units = await loadInventoryData();

    initDonationsChart(donors);
    initBloodTypeChart(units);
    await loadReportTable();

    var reportTypeSelect = document.getElementById('reportType');
    if (reportTypeSelect) {
        reportTypeSelect.addEventListener('change', function () {
            console.log("Report type changed to:", this.value);
            loadReportTable();
            updateStatsCards();
        });
    }

    var applyBtn = document.querySelector('.btn-apply');
    if (applyBtn) {
        applyBtn.addEventListener('click', function () {
            loadReportTable();
            updateStatsCards();
        });
    }
});
document.addEventListener('DOMContentLoaded', () => {

    const toggleBtn = document.getElementById("toggleSidebar");
    const sidebar = document.querySelector(".sidebar");

    if (!toggleBtn || !sidebar) return;

    // restore الحالة
    if (localStorage.getItem("sidebar") === "closed") {
        sidebar.classList.add("closed");
    }

    toggleBtn.onclick = () => {

        sidebar.classList.toggle("closed");

        if (sidebar.classList.contains("closed")) {
            localStorage.setItem("sidebar", "closed");
        } else {
            localStorage.setItem("sidebar", "open");
        }
    };

});