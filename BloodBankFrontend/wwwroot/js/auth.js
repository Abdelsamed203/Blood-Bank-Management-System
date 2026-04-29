// ========================================
// AUTHENTICATION SERVICE - WITH ROLES
// ========================================

const AUTH_API = "https://localhost:7074/api/Auth";

// ========================================
// SHOW TOAST MESSAGE
// ========================================
function showToast(message, isError = false) {
    const existingToast = document.querySelector('.toast-message');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-message';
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
        z-index: 9999;
        border: 1px solid rgba(168, 85, 247, 0.4);
        font-family: 'Inter', sans-serif;
    `;
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ========================================
// LOGIN FUNCTION
// ========================================
async function login() {
    const email = document.getElementById('user_email').value;
    const password = document.getElementById('user_password').value;

    if (!email || !password) {
        showToast("Please enter email and password", true);
        return;
    }

    console.log("🔐 Attempting login for:", email);

    try {
        const response = await fetch(`${AUTH_API}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        console.log("📥 Response status:", response.status);

        const responseText = await response.text();
        console.log("📥 Raw response:", responseText);

        if (!response.ok) {
            if (responseText === "Invalid email or password" || responseText.includes("Invalid")) {
                showToast("Invalid email or password", true);
            } else {
                showToast(`Login failed: ${responseText || response.status}`, true);
            }
            return;
        }

        let result;
        try {
            result = JSON.parse(responseText);
        } catch (e) {
            console.error("Failed to parse JSON:", e);
            showToast("Server returned invalid response", true);
            return;
        }

        console.log("✅ Login response:", result);

        if (result.token) {
            localStorage.setItem('token', result.token);
        } else {
            showToast("No token received from server", true);
            return;
        }

        const userData = {
            id: result.id,
            name: result.name || email.split('@')[0],
            email: result.email || email,
            role: result.role || "Staff",        // ← حفظ الصلاحية
            createdAt: result.createdAt,
            avatar: result.avatar
        };

        localStorage.setItem('user', JSON.stringify(userData));
        console.log("✅ User data saved:", userData);
        console.log("✅ User role:", userData.role);

        showToast(`Welcome ${userData.name} (${userData.role})! Redirecting...`, false);

        // Redirect to dashboard
        window.location.href = 'dashboard.html';

    } catch (error) {
        console.error("❌ Connection error:", error);
        showToast("Cannot connect to server. Please check if API is running on https://localhost:7074", true);
    }
}

// ========================================
// REGISTER FUNCTION - مع إمكانية اختيار الصلاحية (للمطورين)
// ========================================
async function register() {
    const name = document.getElementById('user_name').value;
    const email = document.getElementById('user_email').value;
    const password = document.getElementById('user_password').value;
    const confirmPassword = document.getElementById('user_confirm_password').value;
    const role = document.getElementById('user_role').value;  // ← جلب الدور المختار

    if (!name || !email || !password) {
        showToast("Please fill all fields", true);
        return;
    }

    if (!role) {
        showToast("Please select a role (Staff, Doctor, or Admin)", true);
        return;
    }

    if (password !== confirmPassword) {
        showToast("Passwords do not match", true);
        return;
    }

    if (password.length < 6) {
        showToast("Password must be at least 6 characters", true);
        return;
    }

    console.log("📝 Attempting registration for:", email, "Role:", role);

    try {
        const response = await fetch(`${AUTH_API}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password, role })
        });

        const result = await response.json();
        console.log("📥 Register response:", result);

        if (response.ok) {
            showToast(`${role} account created successfully! Please login.`, false);
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        } else {
            showToast(result.message || "Registration failed", true);
        }
    } catch (error) {
        console.error("❌ Connection error:", error);
        showToast("Cannot connect to server. Please check if API is running.", true);
    }
}
// ========================================
// CHECK IF USER IS ALREADY LOGGED IN
// ========================================
function checkAuth() {
    const token = localStorage.getItem('token');
    const currentPage = window.location.pathname.split('/').pop();

    console.log("🔍 Checking auth - Token exists:", !!token);
    console.log("🔍 Current page:", currentPage);

    // If on dashboard and no token, redirect to login
    if ((currentPage === 'dashboard.html' || currentPage === '') && !token) {
        console.log("❌ No token, redirecting to login");
        window.location.href = 'index.html';
        return false;
    }

    return !!token;
}

// ========================================
// GET CURRENT USER
// ========================================
function getCurrentUser() {
    const user = localStorage.getItem('user');
    if (user) {
        try {
            return JSON.parse(user);
        } catch (e) {
            return null;
        }
    }
    return null;
}

// ========================================
// GET USER ROLE (للاستخدام في باقي الصفحات)
// ========================================
function getUserRole() {
    const user = getCurrentUser();
    return user?.role || 'Staff';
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
// GET TOKEN
// ========================================
function getToken() {
    return localStorage.getItem('token');
}

// ========================================
// AUTH HEADERS
// ========================================
function authHeaders() {
    const token = getToken();
    return {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
    };
}

// ========================================
// LOGOUT FUNCTION
// ========================================
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('lastLogin');
    localStorage.removeItem('avatar');
    window.location.href = 'index.html';
}

// ========================================
// UPDATE SIDEBAR USER INFO (للاستخدام في الصفحات الأخرى)
// ========================================
function updateSidebarUserInfo() {
    const user = getCurrentUser();
    const userNameSpan = document.getElementById('userName');
    const userEmailSpan = document.getElementById('userEmail');
    const userAvatar = document.getElementById('userAvatar');
    
    if (userNameSpan) userNameSpan.innerText = user?.name || 'Admin';
    if (userEmailSpan) userEmailSpan.innerText = user?.email || 'admin@bbms.com';
    
    if (userAvatar) {
        const savedAvatar = localStorage.getItem('avatar');
        if (savedAvatar && savedAvatar !== 'null') {
            userAvatar.style.backgroundImage = `url(${savedAvatar})`;
            userAvatar.style.backgroundSize = 'cover';
            userAvatar.style.backgroundPosition = 'center';
            userAvatar.style.backgroundColor = 'transparent';
            userAvatar.innerText = '';
        } else {
            userAvatar.style.backgroundImage = '';
            userAvatar.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
            userAvatar.innerText = (user?.name || 'A').charAt(0).toUpperCase();
        }
    }
}

// ========================================
// APPLY ROLE PERMISSIONS (للاستخدام في الصفحات)
// ========================================
function applyRolePermissions() {
    const userRole = getUserRole();
    console.log("🔐 Applying role permissions for:", userRole);
    
    // أزرار الحذف والتعديل - فقط Admin
    if (!isAdmin()) {
        document.querySelectorAll('.action-btn.delete, .action-btn.edit, .action-btn.remove').forEach(btn => {
            btn.style.display = 'none';
        });
    }
    
    // زر إضافة متبرع - Admin و Staff
    if (!isStaff()) {
        const addBtns = document.querySelectorAll('.btn-primary');
        addBtns.forEach(btn => {
            if (btn.innerText.includes('Add') || btn.innerText.includes('New')) {
                btn.style.display = 'none';
            }
        });
    }
    
    // أزرار معالجة الطلبات - Admin و Doctor
    if (!isDoctor()) {
        document.querySelectorAll('.action-btn.process').forEach(btn => {
            btn.style.display = 'none';
        });
    }
    
    // إدارة المستخدمين - فقط Admin
    if (!isAdmin()) {
        const usersLink = document.querySelector('a[href="users.html"]');
        if (usersLink) usersLink.style.display = 'none';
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
        
        let icon = 'fa-shield-alt';
        let color = '#a855f7';
        
        if (userRole === 'Admin') {
            icon = 'fa-crown';
            color = '#fbbf24';
        } else if (userRole === 'Doctor') {
            icon = 'fa-stethoscope';
            color = '#22c55e';
        } else if (userRole === 'Staff') {
            icon = 'fa-user-check';
            color = '#3b82f6';
        }
        
        roleBadge.innerHTML = `<i class="fa-solid ${icon}" style="margin-right: 5px;"></i> ${userRole}`;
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
// INITIALIZE PAGE
// ========================================
document.addEventListener('DOMContentLoaded', function () {
    console.log("Auth page loaded");
    checkAuth();

    // Add enter key handler for login
    const passwordField = document.getElementById('user_password');
    if (passwordField) {
        passwordField.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                login();
            }
        });
    }

    // Add enter key handler for register confirmation
    const confirmField = document.getElementById('user_confirm_password');
    if (confirmField) {
        confirmField.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                register();
            }
        });
    }
});