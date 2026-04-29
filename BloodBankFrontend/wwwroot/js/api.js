const API = "https://localhost:7074/api";

function getToken() {
    return localStorage.getItem("token");
}

function authHeaders() {
    return {
        "Authorization": "Bearer " + getToken(),
        "Content-Type": "application/json"
    };
}
/**
 * ملف API مساعد
 * يحتوي على الدوال المشتركة للمصادقة والطلبات
 */

// URL قاعدة البيانات (قم بتغييرها حسب بيئتك)
const API_BASE_URL = "https://localhost:7074/api";

/**
 * دالة الحصول على التوكن من localStorage
 */
function getToken() {
    const token = localStorage.getItem("token");
    return token ? token : null;
}

/**
 * دالة حفظ التوكن في localStorage
 */
function setToken(token) {
    if (token) {
        localStorage.setItem("token", token);
    }
}

/**
 * دالة حذف التوكن
 */
function removeToken() {
    localStorage.removeItem("token");
}

/**
 * دالة الحصول على رؤوس الطلب مع المصادقة
 */
function authHeaders() {
    const token = getToken();
    return {
        "Content-Type": "application/json",
        "Authorization": token ? `Bearer ${token}` : ""
    };
}

/**
 * دالة طلب GET
 */
function apiGet(endpoint) {
    return fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'GET',
        headers: authHeaders()
    }).then(handleResponse);
}

/**
 * دالة طلب POST
 */
function apiPost(endpoint, data) {
    return fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data)
    }).then(handleResponse);
}

/**
 * دالة طلب PUT
 */
function apiPut(endpoint, data) {
    return fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data)
    }).then(handleResponse);
}

/**
 * دالة طلب DELETE
 */
function apiDelete(endpoint) {
    return fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'DELETE',
        headers: authHeaders()
    }).then(handleResponse);
}

/**
 * دالة معالجة الاستجابة
 */
function handleResponse(response) {
    if (response.status === 401) {
        // توكن منتهي الصلاحية
        removeToken();
        window.location.href = "login.html";
        throw new Error('انتهت صلاحية الجلسة');
    }

    if (!response.ok) {
        throw new Error(`خطأ في الطلب: ${response.status}`);
    }

    return response.json();
}

/**
 * دالة عرض رسالة نجاح
 */
function showSuccess(message, duration = 3000) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(46, 204, 113, 0.2);
        border: 1px solid #2ecc71;
        color: #2ecc71;
        padding: 16px 20px;
        border-radius: 8px;
        font-family: 'Cairo', sans-serif;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.innerHTML = `<i class="fa-solid fa-circle-check" style="margin-left: 8px;"></i> ${message}`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

/**
 * دالة عرض رسالة خطأ
 */
function showError(message, duration = 3000) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(255, 45, 111, 0.2);
        border: 1px solid #ff2d6f;
        color: #ff2d6f;
        padding: 16px 20px;
        border-radius: 8px;
        font-family: 'Cairo', sans-serif;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.innerHTML = `<i class="fa-solid fa-circle-exclamation" style="margin-left: 8px;"></i> ${message}`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

/**
 * دالة عرض رسالة تحذير
 */
function showWarning(message, duration = 3000) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(255, 165, 0, 0.2);
        border: 1px solid #ffa500;
        color: #ffa500;
        padding: 16px 20px;
        border-radius: 8px;
        font-family: 'Cairo', sans-serif;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.innerHTML = `<i class="fa-solid fa-circle-info" style="margin-left: 8px;"></i> ${message}`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

/**
 * إضافة animations CSS
 */
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateX(100%);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }

    @keyframes fadeOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
`;

if (document.head) {
    document.head.appendChild(styleSheet);
}

// التعامل مع الأخطاء العامة
window.addEventListener('error', (event) => {
    console.error('خطأ عام:', event.error);
});

// التعامل مع الأخطاء في الـ Promises
window.addEventListener('unhandledrejection', (event) => {
    console.error('خطأ غير مُعالج:', event.reason);
});
