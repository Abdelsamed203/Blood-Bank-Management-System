const API_BASE = "https://localhost:7074/api";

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

async function loadSettings() {
    try {
        const response = await fetch(API_BASE + "/Email/settings", { headers: authHeaders() });
        if (response.ok) {
            const settings = await response.json();

            const smtpHost = document.getElementById("smtpHost");
            const smtpPort = document.getElementById("smtpPort");
            const smtpUser = document.getElementById("smtpUser");
            const smtpPassword = document.getElementById("smtpPassword");
            const fromEmail = document.getElementById("fromEmail");
            const fromName = document.getElementById("fromName");
            const lowStockThreshold = document.getElementById("lowStockThreshold");

            if (smtpHost) smtpHost.value = settings.smtpHost || "";
            if (smtpPort) smtpPort.value = settings.smtpPort || "587";
            if (smtpUser) smtpUser.value = settings.smtpUser || "";
            if (smtpPassword) smtpPassword.value = settings.smtpPassword || "";
            if (fromEmail) fromEmail.value = settings.fromEmail || "";
            if (fromName) fromName.value = settings.fromName || "";
            if (lowStockThreshold) lowStockThreshold.value = settings.lowStockThreshold || "10";
        }
    } catch (error) {
        console.error("Error loading settings:", error);
        showToast("Failed to load settings", true);
    }
}

async function saveSettings() {
    const smtpHost = document.getElementById("smtpHost");
    const smtpPort = document.getElementById("smtpPort");
    const smtpUser = document.getElementById("smtpUser");
    const smtpPassword = document.getElementById("smtpPassword");
    const fromEmail = document.getElementById("fromEmail");
    const fromName = document.getElementById("fromName");
    const lowStockThreshold = document.getElementById("lowStockThreshold");

    const settings = {
        smtpHost: smtpHost ? smtpHost.value : "",
        smtpPort: parseInt((smtpPort ? smtpPort.value : "587")) || 587,
        smtpUser: smtpUser ? smtpUser.value : "",
        smtpPassword: smtpPassword ? smtpPassword.value : "",
        fromEmail: fromEmail ? fromEmail.value : "",
        fromName: fromName ? fromName.value : "",
        lowStockThreshold: parseInt((lowStockThreshold ? lowStockThreshold.value : "10")) || 10
    };

    try {
        const response = await fetch(API_BASE + "/Email/settings", {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify(settings)
        });

        if (response.ok) {
            showToast("Settings saved successfully!", false);
        } else {
            const error = await response.text();
            console.error("Save error:", error);
            showToast("Failed to save settings", true);
        }
    } catch (error) {
        console.error("Save error:", error);
        showToast("Connection error", true);
    }
}

function testEmail() {
    const testModal = document.getElementById("testModal");
    if (testModal) {
        testModal.classList.add("show");
    }
}

function closeTestModal() {
    const testModal = document.getElementById("testModal");
    if (testModal) {
        testModal.classList.remove("show");
    }
}

async function sendTestEmail() {
    const testEmailInput = document.getElementById("testEmail");
    const testEmail = testEmailInput ? testEmailInput.value : "";

    console.log("Sending test email to:", testEmail);

    if (!testEmail) {
        showToast("Please enter an email address", true);
        return;
    }

    try {
        const requestBody = JSON.stringify({ email: testEmail });
        console.log("Request body:", requestBody);

        const response = await fetch(API_BASE + "/Email/test", {
            method: "POST",
            headers: authHeaders(),
            body: requestBody
        });

        console.log("Response status:", response.status);

        if (response.ok) {
            const result = await response.json();
            console.log("Response:", result);
            showToast("Test email sent successfully!", false);
            closeTestModal();
        } else {
            const errorText = await response.text();
            console.error("Error response:", errorText);
            showToast("Failed to send test email: " + response.status, true);
        }
    } catch (error) {
        console.error("Send test email error:", error);
        showToast("Connection error: " + error.message, true);
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("overlay");

    if (sidebar) sidebar.classList.toggle("closed");
    if (overlay) overlay.classList.toggle("active");
}

document.addEventListener("DOMContentLoaded", function () {
    loadUserData();
    loadSettings();

    const toggleBtn = document.getElementById("toggleSidebar");
    if (toggleBtn) toggleBtn.onclick = toggleSidebar;

    const overlay = document.getElementById("overlay");
    if (overlay) {
        overlay.onclick = function () {
            const sidebar = document.getElementById("sidebar");
            if (sidebar) sidebar.classList.add("closed");
            overlay.classList.remove("active");
        };
    }
});