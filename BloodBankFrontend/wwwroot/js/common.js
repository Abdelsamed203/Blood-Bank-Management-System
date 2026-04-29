// ========================================
// COMMON FUNCTIONS - FOR ALL PAGES
// ========================================

// جلب التوكن
function getToken() {
    return localStorage.getItem('token');
}

// جلب الصورة من الداتابيز وعرضها في كل الصفحات
async function loadAvatarForAllPages() {
    try {
        var token = getToken();
        if (!token) return;

        var response = await fetch('https://localhost:7074/api/Auth/get-avatar', {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            var result = await response.json();
            if (result.avatarUrl && result.avatarUrl !== 'null' && result.avatarUrl !== 'undefined') {
                localStorage.setItem('avatar', result.avatarUrl);
                updateAllAvatarsOnPage(result.avatarUrl);
            } else {
                // لو مفيش صورة، اعرض الحرف الأول
                var savedUser = localStorage.getItem('user');
                var userName = 'A';
                if (savedUser) {
                    try {
                        var user = JSON.parse(savedUser);
                        userName = user.name || user.fullName || 'A';
                    } catch (e) { }
                }
                var firstLetter = userName.charAt(0).toUpperCase();
                updateAllAvatarsWithLetter(firstLetter);
            }
        }
    } catch (error) {
        console.error("Error loading avatar:", error);
        // Fallback to localStorage
        var savedAvatar = localStorage.getItem('avatar');
        if (savedAvatar && savedAvatar !== 'null' && savedAvatar !== 'undefined') {
            updateAllAvatarsOnPage(savedAvatar);
        }
    }
}

// تحديث كل عناصر الصورة في الصفحة الحالية
function updateAllAvatarsOnPage(avatarUrl) {
    var allAvatars = document.querySelectorAll('.avatar, .user-profile .avatar, #userAvatar');
    for (var i = 0; i < allAvatars.length; i++) {
        var el = allAvatars[i];
        if (el) {
            el.style.backgroundImage = 'url(' + avatarUrl + ')';
            el.style.backgroundSize = 'cover';
            el.style.backgroundPosition = 'center';
            el.style.backgroundColor = 'transparent';
            el.innerText = '';
        }
    }
}

// عرض الحرف الأول بدل الصورة
function updateAllAvatarsWithLetter(letter) {
    var allAvatars = document.querySelectorAll('.avatar, .user-profile .avatar, #userAvatar');
    for (var i = 0; i < allAvatars.length; i++) {
        var el = allAvatars[i];
        if (el) {
            el.style.backgroundImage = '';
            el.style.background = 'linear-gradient(135deg, #a855f7, #3b82f6)';
            el.innerText = letter;
        }
    }
}

// تحميل بيانات المستخدم
async function loadUserDataForAllPages() {
    try {
        var token = getToken();
        if (!token) return;

        var response = await fetch('https://localhost:7074/api/Auth/current', {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            var user = await response.json();
            localStorage.setItem('user', JSON.stringify(user));

            // تحديث الاسم والإيميل في الصفحة
            var userNameSpan = document.getElementById('userName');
            var userEmailSpan = document.getElementById('userEmail');

            if (userNameSpan) userNameSpan.innerText = user.name || user.fullName || 'Admin';
            if (userEmailSpan) userEmailSpan.innerText = user.email || 'admin@bbms.com';

            // تحديث الصورة
            await loadAvatarForAllPages();
        }
    } catch (error) {
        console.error("Error loading user data:", error);
        // Fallback to localStorage
        var savedUser = localStorage.getItem('user');
        if (savedUser) {
            try {
                var user = JSON.parse(savedUser);
                var userNameSpan = document.getElementById('userName');
                var userEmailSpan = document.getElementById('userEmail');
                if (userNameSpan) userNameSpan.innerText = user.name || 'Admin';
                if (userEmailSpan) userEmailSpan.innerText = user.email || 'admin@bbms.com';
            } catch (e) { }
        }
    }
}

// تحديث البادجات في كل الصفحات
async function updateBadges() {
    try {
        var donorsRes = await fetch('https://localhost:7074/api/Donor?page=1&pageSize=1000');
        if (donorsRes.ok) {
            var donors = await donorsRes.json();
            var donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = donors.length;
        }

        var requestsRes = await fetch('https://localhost:7074/api/Request?page=1&pageSize=1000');
        if (requestsRes.ok) {
            var requests = await requestsRes.json();
            var pending = requests.filter(function (r) { return r.status === "Pending"; }).length;
            var requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
        }
    } catch (error) {
        console.error("Error updating badges:", error);
    }
}

// تنفيذ عند تحميل أي صفحة
document.addEventListener('DOMContentLoaded', function () {
    console.log("Common script loaded - updating avatar and user data");
    loadUserDataForAllPages();
    updateBadges();
});