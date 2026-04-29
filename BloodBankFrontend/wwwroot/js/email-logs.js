const API_BASE = "https://localhost:7074/api";
let currentPage = 1;
let currentFilter = {
    search: "",
    status: "",
    type: ""
};
let allLogs = [];
let resendId = null;

function getToken() {
    return localStorage.getItem("token");
}

function authHeaders() {
    return {
        "Authorization": "Bearer " + getToken(),
        "Content-Type": "application/json"
    };
}

function showToast(message, isError) {
    const existing = document.querySelector(".toast-message");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = "toast-message";
    const icon = isError ? "fa-circle-exclamation" : "fa-circle-check";
    toast.innerHTML = "<i class=\"fa-solid " + icon + "\"></i> " + message;
    toast.style.backgroundColor = isError ? "#ef4444" : "#22c55e";
    toast.style.color = "white";
    toast.style.position = "fixed";
    toast.style.bottom = "30px";
    toast.style.right = "30px";
    toast.style.padding = "12px 24px";
    toast.style.borderRadius = "12px";
    toast.style.zIndex = "3000";
    toast.style.fontSize = "14px";
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 3000);
}

function loadUserData() {
    const user = localStorage.getItem("user");
    if (user) {
        const userData = JSON.parse(user);
        const userNameSpan = document.getElementById("userName");
        const userEmailSpan = document.getElementById("userEmail");
        const avatar = document.getElementById("avatar");

        if (userNameSpan) userNameSpan.innerText = userData.name || "Admin";
        if (userEmailSpan) userEmailSpan.innerText = userData.email || "admin@bbms.com";
        if (avatar) {
            const firstChar = (userData.name || "A").charAt(0).toUpperCase();
            avatar.innerText = firstChar;
        }
    }
}

async function loadStats() {
    try {
        const response = await fetch(API_BASE + "/Email/stats", { headers: authHeaders() });
        if (response.ok) {
            const stats = await response.json();
            const totalEmails = document.getElementById("totalEmails");
            const sentEmails = document.getElementById("sentEmails");
            const failedEmails = document.getElementById("failedEmails");
            const successRate = document.getElementById("successRate");

            if (totalEmails) totalEmails.innerText = stats.total || 0;
            if (sentEmails) sentEmails.innerText = stats.sent || 0;
            if (failedEmails) failedEmails.innerText = stats.failed || 0;
            if (successRate) successRate.innerText = stats.successRate || "0%";
        }
    } catch (error) {
        console.error("Error loading stats:", error);
    }
}

async function loadLogs() {
    try {
        let url = API_BASE + "/Email/logs?page=" + currentPage + "&pageSize=20";
        if (currentFilter.search) url = url + "&search=" + encodeURIComponent(currentFilter.search);
        if (currentFilter.status) url = url + "&status=" + currentFilter.status;
        if (currentFilter.type) url = url + "&type=" + currentFilter.type;

        const response = await fetch(url, { headers: authHeaders() });
        if (response.ok) {
            const result = await response.json();
            allLogs = result.items || result;
            renderTable();
            const totalPages = result.totalPages || Math.ceil((result.totalCount || allLogs.length) / 20);
            renderPagination(totalPages);
        } else {
            showToast("Failed to load logs", true);
        }
    } catch (error) {
        console.error("Error loading logs:", error);
        showToast("Connection error", true);
    }
}

function renderTable() {
    const tbody = document.getElementById("logsTableBody");
    if (!tbody) return;

    if (!allLogs || allLogs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">📭 No email logs found</td></tr>';
        return;
    }

    let html = "";
    for (var i = 0; i < allLogs.length; i++) {
        var log = allLogs[i];
        var statusClass = "status-pending";
        if (log.status === "Sent") statusClass = "status-sent";
        else if (log.status === "Failed") statusClass = "status-failed";

        var date = new Date(log.sentAt).toLocaleString();
        var subjectText = log.subject ? (log.subject.substring(0, 50) || "-") : "-";
        var emailType = log.emailType || "-";

        html = html + `
            <tr>
                <td>${log.id}</td>
                <td>${escapeHtml(log.recipientEmail)}</td>
                <td>${escapeHtml(subjectText)}</td>
                <td><span class="status-badge" style="background: rgba(168,85,247,0.2); color: #a855f7;">${emailType}</span></td>
                <td><span class="status-badge ${statusClass}">${log.status}</span></td>
                <td>${date}</td>
                <td>
                    ${log.status === "Failed" ? '<button class="btn-resend" onclick="openResendModal(' + log.id + ', \'' + log.recipientEmail + '\')"><i class="fa-solid fa-rotate-right"></i> Resend</button>' : ''}
                    <button class="btn-view" onclick="viewEmail(' + log.id + ')"><i class="fa-solid fa-eye"></i> View</button>
                </td>
            </tr>
        `;
    }
    tbody.innerHTML = html;
}

function renderPagination(totalPages) {
    const paginationDiv = document.getElementById("pagination");
    if (!paginationDiv) return;

    if (totalPages <= 1) {
        paginationDiv.innerHTML = "";
        return;
    }

    let html = "";
    for (var i = 1; i <= totalPages; i++) {
        var activeClass = (i === currentPage) ? "active" : "";
        html = html + '<button class="' + activeClass + '" onclick="goToPage(' + i + ')">' + i + '</button>';
    }
    paginationDiv.innerHTML = html;
}

function goToPage(page) {
    currentPage = page;
    loadLogs();
}

function filterLogs() {
    var searchInput = document.getElementById("searchInput");
    var statusFilter = document.getElementById("statusFilter");
    var typeFilter = document.getElementById("typeFilter");

    currentFilter.search = searchInput ? searchInput.value : "";
    currentFilter.status = statusFilter ? statusFilter.value : "";
    currentFilter.type = typeFilter ? typeFilter.value : "";
    currentPage = 1;
    loadLogs();
}

function openResendModal(id, email) {
    resendId = id;
    var resendEmailSpan = document.getElementById("resendEmail");
    if (resendEmailSpan) resendEmailSpan.innerText = email;

    var modal = document.getElementById("resendModal");
    if (modal) modal.classList.add("show");
}

function closeResendModal() {
    var modal = document.getElementById("resendModal");
    if (modal) modal.classList.remove("show");
    resendId = null;
}

async function confirmResend() {
    if (!resendId) return;

    try {
        const response = await fetch(API_BASE + "/Email/resend/" + resendId, {
            method: "POST",
            headers: authHeaders()
        });

        if (response.ok) {
            showToast("Email resent successfully!", false);
            closeResendModal();
            loadLogs();
            loadStats();
        } else {
            showToast("Failed to resend email", true);
        }
    } catch (error) {
        showToast("Connection error", true);
    }
}

async function viewEmail(id) {
    var log = null;
    for (var i = 0; i < allLogs.length; i++) {
        if (allLogs[i].id === id) {
            log = allLogs[i];
            break;
        }
    }

    if (log && log.body) {
        var win = window.open();
        win.document.write(`
            <html>
                <head><title>Email Content</title></head>
                <body style="font-family: Arial; padding: 20px;">
                    ${log.body}
                </body>
            </html>
        `);
    } else {
        showToast("Email body not available", true);
    }
}

function escapeHtml(text) {
    if (!text) return "";
    var div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function toggleSidebar() {
    var sidebar = document.getElementById("sidebar");
    var overlay = document.getElementById("overlay");

    if (sidebar) sidebar.classList.toggle("closed");
    if (overlay) overlay.classList.toggle("active");
    var isClosed = sidebar ? sidebar.classList.contains("closed") : false;
    localStorage.setItem("sidebar", isClosed ? "closed" : "open");
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "index.html";
}

document.addEventListener("DOMContentLoaded", function () {
    loadUserData();
    loadStats();
    loadLogs();

    var toggleBtn = document.getElementById("toggleSidebar");
    if (toggleBtn) toggleBtn.onclick = toggleSidebar;

    var overlay = document.getElementById("overlay");
    if (overlay) {
        overlay.onclick = function () {
            var sidebar = document.getElementById("sidebar");
            if (sidebar) sidebar.classList.add("closed");
            overlay.classList.remove("active");
        };
    }

    var savedSidebar = localStorage.getItem("sidebar");
    if (savedSidebar === "closed") {
        var sidebar = document.getElementById("sidebar");
        if (sidebar) sidebar.classList.add("closed");
    }
});