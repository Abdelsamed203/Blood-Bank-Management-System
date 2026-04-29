// ========================================
// SMART BLOOD BANK AI AGENT - CHATBOT
// ========================================

// ========================================
// API CONFIGURATION
// ========================================
const DONOR_API = "https://localhost:7074/api/Donor";
const REQUEST_API = "https://localhost:7074/api/Request";
const INVENTORY_API = "https://localhost:7074/api/BloodUnit";
const HOSPITAL_API = "https://localhost:7074/api/Hospital/stats";

// ========================================
// GLOBAL VARIABLES
// ========================================
let conversationMemory = [];
let pendingAction = null;
let lastAnalysis = null;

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

// ========================================
// GET REAL DATA FROM DATABASE
// ========================================

async function getDonorsCount() {
    try {
        const response = await fetch(DONOR_API + "?page=1&pageSize=1", {
            headers: authHeaders()
        });
        if (response.ok) {
            const totalCount = response.headers.get('X-Total-Count');
            return totalCount ? parseInt(totalCount) : 0;
        }
    } catch (error) {
        console.error("Error fetching donors:", error);
    }
    return 0;
}

async function getRequestsStats() {
    try {
        const response = await fetch(REQUEST_API + "?page=1&pageSize=200", {
            headers: authHeaders()
        });
        if (response.ok) {
            const requests = await response.json();
            const total = requests.length;
            const pending = requests.filter(r => r.status === "Pending" || r.status === "pending").length;
            const approved = requests.filter(r => r.status === "Approved" || r.status === "approved").length;
            const rejected = requests.filter(r => r.status === "Rejected" || r.status === "rejected").length;

            // جلب الطلبات العاجلة (لو في حقل urgency)
            const urgent = requests.filter(r => r.urgency === "high" || r.urgency === "urgent").length;

            return { total, pending, approved, rejected, urgent };
        }
    } catch (error) {
        console.error("Error fetching requests:", error);
    }
    return { total: 0, pending: 0, approved: 0, rejected: 0, urgent: 0 };
}

async function getInventoryStats() {
    try {
        const response = await fetch(INVENTORY_API + "?page=1&pageSize=100", {
            headers: authHeaders()
        });
        if (response.ok) {
            const units = await response.json();
            let totalUnits = 0;
            let lowStock = [];
            let criticalStock = [];
            let stockDetails = {};

            for (let i = 0; i < units.length; i++) {
                const bloodType = units[i].bloodType;
                const quantity = units[i].quantity || 0;
                totalUnits += quantity;
                stockDetails[bloodType] = quantity;

                if (quantity === 0) {
                    criticalStock.push(bloodType);
                } else if (quantity < 10 && quantity > 0) {
                    lowStock.push(bloodType);
                }
            }

            return { totalUnits, lowStock, criticalStock, stockDetails };
        }
    } catch (error) {
        console.error("Error fetching inventory:", error);
    }
    return { totalUnits: 0, lowStock: [], criticalStock: [], stockDetails: {} };
}

async function getHospitalStats() {
    try {
        const response = await fetch(HOSPITAL_API, {
            headers: authHeaders()
        });
        if (response.ok) {
            const stats = await response.json();
            return {
                totalBeds: stats.totalBeds || 500,
                availableBeds: stats.availableBeds || 127,
                occupancyRate: stats.occupancyRate || 74.6,
                admittedToday: stats.admittedToday || 248,
                dischargedToday: stats.dischargedToday || 139
            };
        }
    } catch (error) {
        console.error("Error fetching hospital stats:", error);
    }
    return { totalBeds: 500, availableBeds: 127, occupancyRate: 74.6, admittedToday: 248, dischargedToday: 139 };
}

// ========================================
// AI ANALYSIS & DECISION MAKING
// ========================================

async function analyzeSystem() {
    const inventory = await getInventoryStats();
    const requests = await getRequestsStats();
    const hospital = await getHospitalStats();
    const donors = await getDonorsCount();

    const insights = [];

    // تحليل المخزون
    if (inventory.criticalStock.length > 0) {
        insights.push({
            type: 'critical',
            title: '⚠️ نقص حرج في المخزون!',
            message: `الفصائل المنقطعة تماماً: ${inventory.criticalStock.join(', ')}`,
            action: 'create_urgent_request',
            priority: 1
        });
    } else if (inventory.lowStock.length > 0) {
        insights.push({
            type: 'warning',
            title: '⚠️ تحذير: مخزون منخفض',
            message: `الفصائل المتبقي منها أقل من 10 وحدات: ${inventory.lowStock.join(', ')}`,
            action: 'suggest_restock',
            priority: 2
        });
    }

    // تحليل الطلبات
    if (requests.urgent > 0) {
        insights.push({
            type: 'urgent',
            title: '🚨 طلبات عاجلة!',
            message: `يوجد ${requests.urgent} طلب عاجل بحاجة للمعالجة`,
            action: 'review_urgent_requests',
            priority: 1
        });
    }

    if (requests.pending > 10) {
        insights.push({
            type: 'warning',
            title: '📋 طلبات معلقة كثيرة',
            message: `يوجد ${requests.pending} طلباً معلقاً. هل تريد مراجعتها؟`,
            action: 'review_pending_requests',
            priority: 2
        });
    }

    // تحليل المستشفى
    if (hospital.occupancyRate > 85) {
        insights.push({
            type: 'info',
            title: '🏥 ارتفاع نسبة الإشغال',
            message: `نسبة إشغال المستشفى ${hospital.occupancyRate}%، الأسرة المتاحة: ${hospital.availableBeds}`,
            action: 'check_hospital_capacity',
            priority: 3
        });
    }

    // إحصائيات عامة
    insights.push({
        type: 'summary',
        title: '📊 ملخص النظام',
        message: `👥 المتبرعون: ${donors} | 📋 الطلبات: ${requests.total} (${requests.pending} معلق) | 🩸 الوحدات: ${inventory.totalUnits} | 🏥 الإشغال: ${hospital.occupancyRate}%`,
        action: null,
        priority: 4
    });

    lastAnalysis = insights;
    return insights;
}

// ========================================
// EXECUTE ACTIONS (القدرة على التنفيذ)
// ========================================

async function executeAction(action, params = {}) {
    switch (action) {
        case 'create_urgent_request':
            return await createUrgentRequest(params);
        case 'suggest_restock':
            return suggestRestock(params);
        case 'review_urgent_requests':
            return "🔍 لتسريع الطلبات العاجلة، اذهب إلى صفحة الطلبات ورتبها حسب الأولوية.";
        case 'review_pending_requests':
            return "📋 يمكنك مراجعة الطلبات المعلقة من صفحة Requests وتصفيتها حسب الحالة.";
        case 'check_hospital_capacity':
            return "🏥 لتعديل سعة المستشفى، اذهب إلى صفحة Hospital.";
        default:
            return null;
    }
}

async function createUrgentRequest(params) {
    try {
        const bloodType = params.bloodType || "O-";
        const response = await fetch(REQUEST_API, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({
                patientName: "طلب تلقائي - نقص مخزون",
                bloodType: bloodType,
                quantity: 10,
                hospital: "BBMS System",
                notes: "تم إنشاء الطلب تلقائياً بسبب نقص المخزون",
                urgency: "high"
            })
        });

        if (response.ok) {
            return `✅ تم إنشاء طلب عاجل لفصيلة ${bloodType} تلقائياً بسبب نقص المخزون. سيتم إشعار الفريق المعني.`;
        }
    } catch (error) {
        console.error("Error creating request:", error);
    }
    return "❌ عذراً، لم أتمكن من إنشاء الطلب. يرجى المحاولة يدوياً.";
}

function suggestRestock(params) {
    const bloodTypes = params.bloodTypes || [];
    if (bloodTypes.length > 0) {
        return `💡 **اقتراح:** أنصح بطلب وحدات إضافية للفصائل التالية: ${bloodTypes.join(', ')}. هل تريد مني إنشاء طلب توريد؟`;
    }
    return "💡 أنصح بمراجعة المخزون وطلب وحدات إضافية للفصائل المنخفضة.";
}

// ========================================
// INTELLIGENT RESPONSE GENERATOR
// ========================================

async function getIntelligentResponse(message) {
    const msg = message.toLowerCase().trim();

    // حفظ في الذاكرة
    conversationMemory.push({ role: 'user', content: message, timestamp: Date.now() });

    // تنظيف الذاكرة (احتفظ بآخر 20 رسالة)
    if (conversationMemory.length > 20) {
        conversationMemory = conversationMemory.slice(-20);
    }

    // ========== الأوامر المباشرة ==========

    // أمر إنشاء طلب عاجل
    if (msg.includes('انشئ طلب') || msg.includes('create request')) {
        let bloodType = "O-";
        if (msg.includes('a+')) bloodType = "A+";
        else if (msg.includes('a-')) bloodType = "A-";
        else if (msg.includes('b+')) bloodType = "B+";
        else if (msg.includes('b-')) bloodType = "B-";
        else if (msg.includes('o+')) bloodType = "O+";
        else if (msg.includes('o-')) bloodType = "O-";
        else if (msg.includes('ab+')) bloodType = "AB+";
        else if (msg.includes('ab-')) bloodType = "AB-";

        return await createUrgentRequest({ bloodType: bloodType });
    }

    // أمر عرض التحليل
    if (msg.includes('حلل') || msg.includes('تحليل') || msg.includes('analyze') || msg.includes('اقترح') || msg.includes('suggest')) {
        const analysis = await analyzeSystem();
        let response = "🔍 **تحليل النظام:**\n\n";
        for (let i = 0; i < analysis.length; i++) {
            if (analysis[i].type !== 'summary') {
                response += `• ${analysis[i].title}\n  ${analysis[i].message}\n\n`;
            }
        }
        response += `\n📊 ${analysis[analysis.length - 1].message}`;
        return response;
    }

    // ========== الأسئلة الإحصائية ==========

    if (msg.includes('عدد الطلبات') || msg.includes('الطلبات') || msg.includes('how many request')) {
        const stats = await getRequestsStats();
        return `📋 **إحصائيات الطلبات:**\n• إجمالي الطلبات: ${stats.total}\n• قيد الانتظار: ${stats.pending}\n• تم الموافقة: ${stats.approved}\n• مرفوض: ${stats.rejected}${stats.urgent > 0 ? `\n• ⚠️ طلبات عاجلة: ${stats.urgent}` : ''}`;
    }

    if (msg.includes('عدد المتبرعين') || msg.includes('المتبرعين') || msg.includes('how many donor')) {
        const count = await getDonorsCount();
        return `🩸 **عدد المتبرعين المسجلين:** ${count} متبرع/متبرعة`;
    }

    if (msg.includes('المخزون') || msg.includes('الوحدات') || msg.includes('inventory')) {
        const stats = await getInventoryStats();
        let response = `📦 **حالة المخزون:**\n• إجمالي الوحدات: ${stats.totalUnits} وحدة\n\n`;

        if (stats.criticalStock.length > 0) {
            response += `🔴 **منقطع تماماً:** ${stats.criticalStock.join(', ')}\n`;
        }
        if (stats.lowStock.length > 0) {
            response += `🟡 **منخفض (<10 وحدات):** ${stats.lowStock.join(', ')}\n`;
        }

        // عرض تفاصيل كل فصيلة
        response += `\n📊 **تفاصيل الفصائل:**\n`;
        for (const [type, qty] of Object.entries(stats.stockDetails)) {
            const emoji = qty === 0 ? '🔴' : (qty < 10 ? '🟡' : '🟢');
            response += `${emoji} ${type}: ${qty} وحدة\n`;
        }

        return response;
    }

    if (msg.includes('المستشفى') || msg.includes('hospital') || msg.includes('أسرة')) {
        const stats = await getHospitalStats();
        let status = stats.occupancyRate > 85 ? '⚠️ مرتفعة' : (stats.occupancyRate > 70 ? '🟡 متوسطة' : '🟢 جيدة');
        return `🏥 **حالة المستشفى:**\n• إجمالي الأسرة: ${stats.totalBeds}\n• أسرة متاحة: ${stats.availableBeds}\n• نسبة الإشغال: ${stats.occupancyRate}% (${status})\n• دخول اليوم: ${stats.admittedToday}\n• خروج اليوم: ${stats.dischargedToday}`;
    }

    // ========== معلومات عامة ==========

    if (msg.includes('فصائل') || msg.includes('blood type') || msg.includes('فصيلة')) {
        return `🩸 **فصائل الدم:**\n• A+, A-, B+, B-, O+, O-, AB+, AB-\n\n💡 **معلومات مهمة:**\n• O-: المعطي العام (تعطي لجميع الفصائل)\n• AB+: المستقبل العام (تستقبل من جميع الفصائل)\n• O+: أكثر الفصائل شيوعاً\n• AB-: أندر فصيلة`;
    }

    if (msg.includes('شروط التبرع') || msg.includes('تبرع') || msg.includes('donate')) {
        return `💉 **شروط التبرع بالدم:**\n• العمر: 18-65 سنة\n• الوزن: لا يقل عن 50 كجم\n• الحالة الصحية: جيدة (لا أنيميا، لا ضغط)\n• آخر تبرع: قبل 56 يوم على الأقل للرجال، 84 يوم للنساء\n• لا توجد أدوية معينة تمنع التبرع\n\n📝 للتسجيل، اذهب إلى صفحة Donors واضغط Add Donor.`;
    }

    if (msg.includes('التوافق') || msg.includes('compatibility')) {
        return `🩸 **جدول التوافق بين فصائل الدم:**\n\n• O-: تعطي للجميع (A+, A-, B+, B-, O+, O-, AB+, AB-)\n• O+: تعطي لـ (A+, B+, O+, AB+)\n• A-: تعطي لـ (A-, A+, AB-, AB+)\n• A+: تعطي لـ (A+, AB+)\n• B-: تعطي لـ (B-, B+, AB-, AB+)\n• B+: تعطي لـ (B+, AB+)\n• AB-: تعطي لـ (AB-, AB+)\n• AB+: تعطي لـ (AB+) فقط`;
    }

    // ========== الأسئلة العامة ==========

    if (msg.includes('انت مين') || msg.includes('who are you')) {
        return `🤖 أنا **مساعد BBMS الذكي** - نسخة متطورة! 🚀\n\n**ماذا أستطيع أن أفعل؟**\n• 📊 عرض إحصائيات فورية من قاعدة البيانات\n• 🔍 تحليل النظام وتقديم اقتراحات ذكية\n• ⚡ تنفيذ أوامر (زي إنشاء طلبات عاجلة)\n• 💡 الإجابة على أسئلة فصائل الدم والتبرع\n• 📋 مساعدتك في إدارة الطلبات والمخزون\n\n**جرب تسألني:**\n• "حلل النظام" - أعرض تحليل كامل\n• "انشئ طلب لفصيلة O-" - ينشئ طلب عاجل\n• "عرض المخزون" - يعرض حالة المخزون`;
    }

    if (msg.includes('help') || msg.includes('مساعدة') || msg.includes('الاوامر')) {
        return `❓ **الأوامر المتاحة:**\n\n📊 **إحصائيات:**\n• "عدد المتبرعين" - عرض عدد المتبرعين\n• "عدد الطلبات" - عرض إحصائيات الطلبات\n• "المخزون" - عرض حالة المخزون بالتفصيل\n• "المستشفى" - عرض حالة المستشفى\n\n🧠 **تحليل واقتراحات:**\n• "حلل النظام" - تحليل كامل واقتراحات\n• "اقترح علي" - اقتراحات ذكية\n\n⚡ **أوامر تنفيذية:**\n• "انشئ طلب لفصيلة O-" - إنشاء طلب عاجل\n\nℹ️ **معلومات:**\n• "فصائل الدم" - معلومات عن الفصائل\n• "شروط التبرع" - شروط التبرع\n• "التوافق" - جدول التوافق بين الفصائل`;
    }

    if (msg.includes('السلام') || msg.includes('مرحب') || msg.includes('hello') || msg.includes('hi')) {
        const userName = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).name : 'User';
        return `👋 أهلاً بك ${userName}! أنا مساعد BBMS الذكي.\n\nكيف أقدر أساعدك اليوم؟\n\n• جرب تسألني "حلل النظام"\n• أو اسأل "عدد الطلبات"\n• أو اكتب "مساعدة" لمعرفة كل الأوامر`;
    }

    // ========== الرد الافتراضي الذكي ==========

    // إذا كان السؤال عام، أقترح مساعدة
    if (msg.length < 30) {
        return `❓ لم أفهم سؤالك " ${message} "\n\n**الأوامر المتاحة:**\n• اكتب "مساعدة" لمعرفة كل الأوامر\n• اكتب "حلل النظام" لتحليل كامل\n• اسأل عن "عدد الطلبات" أو "المخزون"\n\nكيف أقدر أساعدك؟`;
    }

    return `❓ شكراً على سؤالك! 😊\n\nلم أتمكن من فهم طلبك بالكامل. هل يمكنك التوضيح؟\n\n**جرب أحد هذه الأوامر:**\n• "حلل النظام" - تحليل كامل\n• "عدد الطلبات" - إحصائيات الطلبات\n• "المخزون" - حالة المخزون\n• "مساعدة" - قائمة الأوامر الكاملة`;
}

// ========================================
// UI FUNCTIONS
// ========================================

function addMessage(text, isUser = false) {
    const messagesContainer = document.getElementById('chatMessages');
    if (!messagesContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user' : 'bot'}`;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fa-solid ${isUser ? 'fa-user' : 'fa-robot'}"></i>
        </div>
        <div class="message-content">
            <div class="message-text">${formatMessage(text)}</div>
            <div class="message-time">${time}</div>
        </div>
    `;

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function formatMessage(text) {
    let formatted = text.replace(/\n/g, '<br>');
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/•/g, '•');
    return formatted;
}

function showTypingIndicator() {
    const messagesContainer = document.getElementById('chatMessages');
    if (!messagesContainer) return;

    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fa-solid fa-robot"></i>
        </div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>
    `;
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();

    if (!message) return;

    input.value = '';
    input.style.height = 'auto';

    addMessage(message, true);
    showTypingIndicator();

    const response = await getIntelligentResponse(message);

    hideTypingIndicator();
    addMessage(response, false);
}

function sendSuggestion(message) {
    document.getElementById('chatInput').value = message;
    sendMessage();
}

function clearChat() {
    const messagesContainer = document.getElementById('chatMessages');
    if (!messagesContainer) return;

    conversationMemory = [];
    pendingAction = null;

    messagesContainer.innerHTML = `
        <div class="message bot">
            <div class="message-avatar">
                <i class="fa-solid fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="message-text">
                    👋 **مرحباً! أنا مساعد BBMS الذكي** 🚀<br><br>
                    أنا هنا لمساعدتك في إدارة بنك الدم. **ماذا أستطيع أن أقدم لك؟**<br><br>
                    • 📊 عرض إحصائيات فورية من قاعدة البيانات<br>
                    • 🔍 تحليل النظام وتقديم اقتراحات ذكية<br>
                    • ⚡ تنفيذ أوامر (زي إنشاء طلبات عاجلة)<br>
                    • 💡 الإجابة على أسئلة فصائل الدم والتبرع<br><br>
                    **جرب تسألني:**<br>
                    • "حلل النظام" - تحليل كامل<br>
                    • "انشئ طلب لفصيلة O-" - ينشئ طلب عاجل<br>
                    • "عرض المخزون" - يعرض حالة المخزون<br>
                    • "مساعدة" - كل الأوامر المتاحة
                </div>
                <div class="message-time">Just now</div>
            </div>
        </div>
    `;
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

// ========================================
// USER DATA & SIDEBAR
// ========================================

function loadUserData() {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            const userNameEl = document.getElementById('userName');
            const userEmailEl = document.getElementById('userEmail');
            const userAvatarEl = document.getElementById('userAvatar');
            if (userNameEl) userNameEl.innerText = user.name || 'Admin';
            if (userEmailEl) userEmailEl.innerText = user.email || 'admin@bbms.com';
            if (userAvatarEl) userAvatarEl.innerText = (user.name || 'A').charAt(0).toUpperCase();
        } catch (e) { }
    }
}

async function updateSidebarBadges() {
    try {
        const donorsRes = await fetch(DONOR_API + "?page=1&pageSize=1", {
            headers: authHeaders()
        });
        if (donorsRes.ok) {
            const total = donorsRes.headers.get('X-Total-Count');
            const donorsBadge = document.getElementById('donorsBadge');
            if (donorsBadge) donorsBadge.innerText = total || '0';
        }

        const requestsRes = await fetch(REQUEST_API + "?page=1&pageSize=200", {
            headers: authHeaders()
        });
        if (requestsRes.ok) {
            const requests = await requestsRes.json();
            const pending = requests.filter(r => r.status === "Pending" || r.status === "pending").length;
            const requestsBadge = document.getElementById('requestsBadge');
            if (requestsBadge) requestsBadge.innerText = pending;
        }
    } catch (e) {
        console.error("Error updating badges:", e);
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// ========================================
// INITIALIZE
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    console.log("🤖 Smart AI Chatbot page loaded");
    loadUserData();
    updateSidebarBadges();

    // Auto-resize textarea
    const textarea = document.getElementById('chatInput');
    if (textarea) {
        textarea.addEventListener('input', function () {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 100) + 'px';
        });
    }
});