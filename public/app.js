// Telegram Web App initialization
let tg = window.Telegram?.WebApp;
if (tg) {
    tg.ready();
    tg.expand();
}

// API Base URL
const API_BASE = window.location.origin + '/api';

// Global state
let currentUser = null;
let authToken = null;
let currentPage = 'home';
let editingProductId = null;
let editingCategoryId = null;
let isAdmin = false;

// Bootstrap Modal instances
let alertModal = null;
let confirmModal = null;
let confirmCallback = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    authenticateWithTelegram();
    loadCategories();
    checkPaymentCallback();
});

// Helper function to clean up all backdrops aggressively
function cleanupBackdrops() {
    // Remove all backdrops
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach(backdrop => {
        backdrop.remove();
    });
    
    // Remove modal-open class and reset body styles
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    
    // Force remove any remaining backdrop styles
    const style = document.createElement('style');
    style.textContent = `
        .modal-backdrop {
            display: none !important;
        }
    `;
    document.head.appendChild(style);
    
    // Remove the style after a short delay
    setTimeout(() => {
        if (style.parentNode) {
            style.parentNode.removeChild(style);
        }
    }, 100);
}

// Check if we're on auth screen
function isAuthScreen() {
    const authScreen = document.getElementById('auth-screen');
    return authScreen && !authScreen.classList.contains('hidden');
}

// Custom Alert Function (replaces window.alert)
function showAlert(title, message, type = 'info') {
    // Always clean up backdrops first
    cleanupBackdrops();
    
    // If on auth screen, use a simpler alert without backdrop
    if (isAuthScreen()) {
        // Use a custom simple alert for auth screen
        showSimpleAlert(title, message, type);
        return;
    }
    
    const alertIconEl = document.getElementById('alertIcon');
    const alertTitleEl = document.getElementById('alertTitle');
    const alertMessageEl = document.getElementById('alertMessage');
    
    if (!alertIconEl || !alertTitleEl || !alertMessageEl) {
        // Fallback if elements not found
        window.alert(message);
        return;
    }
    
    const iconMap = {
        success: '<i class="bi bi-check-circle-fill text-success" style="font-size: 64px;"></i>',
        error: '<i class="bi bi-x-circle-fill text-danger" style="font-size: 64px;"></i>',
        warning: '<i class="bi bi-exclamation-triangle-fill text-warning" style="font-size: 64px;"></i>',
        info: '<i class="bi bi-info-circle-fill text-info" style="font-size: 64px;"></i>'
    };
    
    alertIconEl.innerHTML = iconMap[type] || iconMap.info;
    alertTitleEl.textContent = title;
    alertMessageEl.textContent = message;
    
    // Try to show modal
    try {
        if (alertModal) {
            // Clean up again before showing
            cleanupBackdrops();
            
            // Set up cleanup after modal is hidden
            const alertModalEl = document.getElementById('alertModal');
            if (alertModalEl) {
                // Use setTimeout to ensure event listener is set before modal shows
                setTimeout(() => {
                    alertModalEl.addEventListener('hidden.bs.modal', function cleanupHandler() {
                        cleanupBackdrops();
                        alertModalEl.removeEventListener('hidden.bs.modal', cleanupHandler);
                    }, { once: true });
                }, 0);
            }
            
            alertModal.show();
        } else {
            // Fallback if Bootstrap not loaded
            window.alert(message);
        }
    } catch (error) {
        console.error('Error showing alert modal:', error);
        cleanupBackdrops();
        // Fallback
        window.alert(message);
    }
}

// Simple alert for auth screen (no backdrop)
function showSimpleAlert(title, message, type = 'info') {
    // Remove any existing simple alerts
    const existingAlert = document.getElementById('simple-alert');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    // Create alert element
    const alertDiv = document.createElement('div');
    alertDiv.id = 'simple-alert';
    alertDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10000;
        background: ${type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        max-width: 90%;
        width: 400px;
        animation: slideDown 0.3s ease-out;
    `;
    
    alertDiv.innerHTML = `
        <div style="display: flex; align-items: center; gap: 12px;">
            <strong style="font-size: 16px;">${title}</strong>
            <span style="flex: 1; font-size: 14px;">${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" style="background: transparent; border: none; color: white; font-size: 20px; cursor: pointer; padding: 0; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">&times;</button>
        </div>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.style.animation = 'slideUp 0.3s ease-out';
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.remove();
                }
            }, 300);
        }
    }, 5000);
}

// Custom Confirm Function (replaces window.confirm)
function showConfirm(title, message, onConfirm, onCancel = null) {
    const confirmTitleEl = document.getElementById('confirmTitle');
    const confirmMessageEl = document.getElementById('confirmMessage');
    const okBtn = document.getElementById('confirmOkBtn');
    const cancelBtn = document.getElementById('confirmCancelBtn');
    
    if (!confirmTitleEl || !confirmMessageEl || !okBtn || !cancelBtn) {
        // Fallback if elements not found
        if (window.confirm(message)) {
            if (onConfirm) onConfirm();
        } else {
            if (onCancel) onCancel();
        }
        return;
    }
    
    confirmTitleEl.textContent = title;
    confirmMessageEl.textContent = message;
    
    // Remove previous event listeners by cloning
    const newOkBtn = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newOkBtn, okBtn);
    
    const newCancelBtn = cancelBtn.cloneNode(true);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
    
    // Add new event listeners
    newOkBtn.addEventListener('click', () => {
        if (confirmModal) {
            confirmModal.hide();
        }
        if (onConfirm) onConfirm();
    });
    
    newCancelBtn.addEventListener('click', () => {
        if (confirmModal) {
            confirmModal.hide();
        }
        if (onCancel) onCancel();
    });
    
    // Try to show modal
    try {
        // Initialize modal if not already initialized
        if (!confirmModal && typeof bootstrap !== 'undefined') {
            const confirmModalEl = document.getElementById('confirmModal');
            if (confirmModalEl) {
                confirmModal = new bootstrap.Modal(confirmModalEl);
            }
        }
        
        if (confirmModal) {
            confirmModal.show();
        } else {
            // Fallback if Bootstrap not loaded
            if (window.confirm(message)) {
                if (onConfirm) onConfirm();
            } else {
                if (onCancel) onCancel();
            }
        }
    } catch (error) {
        console.error('Error showing confirm modal:', error);
        // Fallback
        if (window.confirm(message)) {
            if (onConfirm) onConfirm();
        } else {
            if (onCancel) onCancel();
        }
    }
}

// Check payment callback
function checkPaymentCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    const authority = urlParams.get('authority');
    
    if (paymentStatus === 'success' && authority && authToken) {
        showAlert('پرداخت موفق', 'پرداخت با موفقیت انجام شد!', 'success');
        loadCart();
        // Clean URL
        window.history.replaceState({}, document.title, '/');
    } else if (paymentStatus === 'failed') {
        showAlert('پرداخت ناموفق', 'پرداخت ناموفق بود. لطفاً دوباره تلاش کنید.', 'error');
        window.history.replaceState({}, document.title, '/');
    }
}

// Authenticate with Telegram
async function authenticateWithTelegram() {
    // Check if Telegram Web App is available
    const tg = window.Telegram?.WebApp;
    
    if (!tg) {
        // Not in Telegram, check for existing token
        authToken = localStorage.getItem('authToken');
        isAdmin = localStorage.getItem('isAdmin') === 'true';
        
        if (authToken) {
            showAppScreen();
        } else {
            showAuthScreen();
        }
        return;
    }
    
    // In Telegram, get initData
    const initData = tg.initData;
    
    if (!initData) {
        console.error('Telegram initData not available');
        showAuthScreen();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/telegram`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ initData })
        });
        
        const data = await response.json();
        
        if (response.ok && data.token) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            
            // Check if admin (you can set this based on telegram user id)
            isAdmin = false; // Set based on your admin logic
            localStorage.setItem('isAdmin', isAdmin.toString());
            
            showAppScreen();
        } else {
            console.error('Authentication failed:', data.error);
            showAuthScreen();
        }
    } catch (error) {
        console.error('Error authenticating with Telegram:', error);
        showAuthScreen();
    }
}

// Check authentication
function checkAuth() {
    authToken = localStorage.getItem('authToken');
    isAdmin = localStorage.getItem('isAdmin') === 'true';
    if (authToken) {
        if (isAdmin) {
            showAdminPanel();
        } else {
            fetchUserProfile();
        }
    } else {
        authenticateWithTelegram();
    }
}

// Show auth screen
function showAuthScreen() {
    // Hide auth screen if Telegram is available (should auto-auth)
    const tg = window.Telegram?.WebApp;
    if (tg && tg.initData) {
        // Try to authenticate again
        authenticateWithTelegram();
        return;
    }
    
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('app-screen').classList.add('hidden');
}

// Show app screen
function showAppScreen() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');
    loadProducts();
    loadCart();
}

// Auth functions
function showRegister() {
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('verify-form').classList.add('hidden');
}

function showLogin() {
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('verify-form').classList.add('hidden');
    document.getElementById('admin-login-form').classList.add('hidden');
}

function showAdminLogin() {
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('verify-form').classList.add('hidden');
    document.getElementById('admin-login-form').classList.remove('hidden');
}

function showVerify(userId) {
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('verify-form').classList.remove('hidden');
    document.getElementById('verify-form').setAttribute('data-user-id', userId);
}

// Password validation
function validatePassword(password) {
    if (password.length < 8) {
        return 'رمز عبور باید حداقل ۸ کاراکتر باشد';
    }
    if (/^\d/.test(password)) {
        return 'رمز عبور نباید با عدد شروع شود';
    }
    if (!/[a-z]/.test(password)) {
        return 'رمز عبور باید شامل حرف کوچک باشد';
    }
    if (!/[A-Z]/.test(password)) {
        return 'رمز عبور باید شامل حرف بزرگ باشد';
    }
    return null;
}

async function handleRegister() {
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const full_name = document.getElementById('reg-fullname').value;
    const phone = document.getElementById('reg-phone').value;
    const address = document.getElementById('reg-address').value;

    if (!email || !password || !full_name || !phone || !address) {
        showAlert('خطا', 'لطفاً تمام فیلدها را پر کنید', 'warning');
        return;
    }

    // Validate password
    const passwordError = validatePassword(password);
    if (passwordError) {
        cleanupBackdrops();
        showAlert('خطا در رمز عبور', passwordError, 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, full_name, phone, address })
        });

        const data = await response.json();
        if (response.ok) {
            showVerify(data.user_id);
        } else {
            cleanupBackdrops();
            showAlert('خطا در ثبت‌نام', data.error || 'خطا در ثبت‌نام', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function handleVerify() {
    const code = document.getElementById('verify-code').value;
    const userId = document.getElementById('verify-form').getAttribute('data-user-id');

    if (!code || code.length !== 6) {
        showAlert('خطا', 'لطفاً کد تأیید 6 رقمی را وارد کنید', 'warning');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/auth/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: parseInt(userId), code })
        });

        const data = await response.json();
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            showAppScreen();
        } else {
            cleanupBackdrops();
            showAlert('خطا', data.error || 'کد تأیید نامعتبر است', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        showAlert('خطا', 'لطفاً ایمیل و رمز عبور را وارد کنید', 'warning');
        return;
    }

    // Check if admin login (skip password validation for admin)
    if (email === 'admin' && password === 'admin') {
        isAdmin = true;
        localStorage.setItem('isAdmin', 'true');
        showAdminPanel();
        return;
    }

    // Validate password format for regular users
    const passwordError = validatePassword(password);
    if (passwordError) {
        showAlert('خطا در رمز عبور', passwordError, 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            isAdmin = false;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('isAdmin', 'false');
            showAppScreen();
        } else {
            cleanupBackdrops();
            showAlert('خطا در ورود', data.error || 'ایمیل یا رمز عبور اشتباه است', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function handleAdminLogin() {
    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;

    if (email === 'admin' && password === 'admin') {
        // Create admin session
        isAdmin = true;
        localStorage.setItem('isAdmin', 'true');
        showAdminPanel();
    } else {
            cleanupBackdrops();
            showAlert('خطا', 'ایمیل یا رمز عبور ادمین اشتباه است', 'error');
    }
}

function showAdminPanel() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');
    showPage('admin');
}

// Fetch user profile
async function fetchUserProfile() {
    try {
        const response = await fetch(`${API_BASE}/user/profile`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            currentUser = await response.json();
            showAppScreen();
        } else {
            localStorage.removeItem('authToken');
            showAuthScreen();
        }
    } catch (error) {
        localStorage.removeItem('authToken');
        showAuthScreen();
    }
}

// Load categories (for admin panel and product form)
async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const categories = await response.json();
        
        // Populate product form category select
        const productCategory = document.getElementById('product-category');
        if (productCategory) {
            productCategory.innerHTML = '<option value="">بدون دسته‌بندی</option>';
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = cat.name_fa;
                productCategory.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Store state
let selectedCategoryId = null;
let selectedCategoryName = null;

// Load store categories
async function loadStoreCategories() {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const categories = await response.json();
        displayCategories(categories);
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Display categories
function displayCategories(categories) {
    const container = document.getElementById('categories-grid');
    if (!container) return;

    if (categories.length === 0) {
        container.innerHTML = '<div class="empty-state" data-aos="fade-up"><div class="empty-state-icon"><i class="bi bi-folder-x"></i></div><p>دسته‌بندی‌ای وجود ندارد</p></div>';
        if (typeof AOS !== 'undefined') {
            setTimeout(() => AOS.refresh(), 100);
        }
        return;
    }

    // Hide container to prevent flash
    container.style.visibility = 'hidden';
    container.style.opacity = '0';

    container.innerHTML = categories.map((category, index) => `
        <div class="category-card" onclick="selectCategory(${category.id}, '${category.name_fa}')" data-aos="zoom-in" data-aos-delay="${index * 100}">
            <div class="category-icon">
                <i class="bi bi-folder-fill"></i>
            </div>
            <div class="category-name">${category.name_fa}</div>
            <div class="category-arrow">
                <i class="bi bi-arrow-left"></i>
            </div>
        </div>
    `).join('');
    
    // Force reflow and show container with animations
    container.offsetHeight;
    
    requestAnimationFrame(() => {
        container.style.visibility = 'visible';
        container.style.opacity = '1';
        
        // Refresh AOS after DOM is ready
        if (typeof AOS !== 'undefined') {
            setTimeout(() => {
                AOS.refresh({ hard: true });
            }, 150);
        }
    });
}

// Select category and show products
function selectCategory(categoryId, categoryName) {
    selectedCategoryId = categoryId;
    selectedCategoryName = categoryName;
    
    // Hide categories view, show products view
    document.getElementById('store-categories-view').classList.add('hidden');
    document.getElementById('store-products-view').classList.remove('hidden');
    document.getElementById('store-back-btn').style.display = 'block';
    
    // Update category name
    document.getElementById('selected-category-name').textContent = `محصولات ${categoryName}`;
    
    // Load products for this category
    loadStoreProducts();
}

// Go back to categories
function goToStoreHome() {
    selectedCategoryId = null;
    selectedCategoryName = null;
    
    // Show categories view, hide products view
    document.getElementById('store-categories-view').classList.remove('hidden');
    document.getElementById('store-products-view').classList.add('hidden');
    document.getElementById('store-back-btn').style.display = 'none';
}

// Load products for selected category
async function loadStoreProducts() {
    if (!selectedCategoryId) return;
    
    const sortBy = document.getElementById('sort-filter')?.value;
    
    let url = `${API_BASE}/products?category_id=${selectedCategoryId}`;
    if (sortBy === 'bestseller') url += `&is_bestseller=true`;
    if (sortBy === 'new') url += `&is_new_arrival=true`;

    try {
        const response = await fetch(url);
        const products = await response.json();
        
        // Sort if needed
        if (sortBy === 'price-low') {
            products.sort((a, b) => a.price - b.price);
        } else if (sortBy === 'price-high') {
            products.sort((a, b) => b.price - a.price);
        }

            displayProducts(products, 'store-products-container');
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Load products (for other pages if needed)
async function loadProducts() {
    // Home page doesn't need products anymore
    if (currentPage === 'home') {
        return;
    }
    
    // Store page uses loadStoreProducts instead
    if (currentPage === 'store') {
        if (!selectedCategoryId) {
            loadStoreCategories();
        } else {
            loadStoreProducts();
        }
        return;
    }
}

// Display products
function displayProducts(products, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (products.length === 0) {
        container.innerHTML = '<div class="empty-state" data-aos="fade-up"><div class="empty-state-icon"><i class="bi bi-inbox"></i></div><p>محصولی یافت نشد</p></div>';
        // Refresh AOS for empty state
        if (typeof AOS !== 'undefined') {
            setTimeout(() => AOS.refresh(), 100);
        }
        return;
    }

    // Hide container completely to prevent flash
    container.style.visibility = 'hidden';
    container.style.opacity = '0';
    
    // Calculate delay based on grid position (simulate row-by-row animation)
    const itemsPerRow = Math.floor(container.offsetWidth / 180) || 4; // Approximate items per row
    
    container.innerHTML = products.map((product, index) => {
        const discountPercent = product.discount_percent || 0;
        const finalPrice = discountPercent > 0 ? product.price * (1 - discountPercent / 100) : product.price;
        
        // Calculate row and column for better animation
        // Use a fixed delay per item to ensure sequential animation
        const delay = index * 50; // Simple sequential delay
        
        return `
        <div class="product-card" onclick="showProductDetail(${product.id})" data-aos="fade-up" data-aos-delay="${delay}" style="opacity: 0;">
            <div class="product-image">
                ${product.image_url ? 
                    `<img src="${product.image_url}" alt="${product.name_fa}" class="product-img">` : 
                    `<i class="bi bi-box-seam product-placeholder-icon"></i>`
                }
                <div class="product-badges">
                    ${discountPercent > 0 ? `<span class="product-badge discount"><i class="bi bi-percent"></i> ${Math.round(discountPercent)}</span>` : ''}
                    ${product.is_bestseller ? '<span class="product-badge bestseller"><i class="bi bi-star-fill"></i> پرفروش</span>' : ''}
                    ${product.is_new_arrival ? '<span class="product-badge new"><i class="bi bi-sparkles"></i> جدید</span>' : ''}
                </div>
            </div>
            <div class="product-info">
                <div class="product-name">${product.name_fa}</div>
                <div class="product-price-container">
                    ${discountPercent > 0 ? `
                        <div class="product-price-original">${formatPrice(product.price)} تومان</div>
                        <div class="product-price-final">
                            <i class="bi bi-currency-exchange"></i>
                            ${formatPrice(finalPrice)} تومان
                        </div>
                    ` : `
                        <div class="product-price">
                            <i class="bi bi-currency-exchange"></i>
                            ${formatPrice(product.price)} تومان
                        </div>
                    `}
                </div>
                <div class="product-actions">
                    <button class="btn-add-cart" onclick="event.stopPropagation(); addToCart(${product.id})" title="افزودن به سبد خرید">
                        <i class="bi bi-cart-plus-fill"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    }).join('');
    
    // Force reflow to ensure DOM is updated
    container.offsetHeight;
    
    // Show container and refresh AOS animations
    requestAnimationFrame(() => {
        container.style.visibility = 'visible';
        container.style.opacity = '1';
        
        // Remove inline opacity from cards to let AOS handle it
        const cards = container.querySelectorAll('.product-card, .category-card');
        cards.forEach(card => {
            card.style.opacity = '';
        });
        
        // Refresh AOS after a short delay to ensure all elements are in DOM
        if (typeof AOS !== 'undefined') {
            setTimeout(() => {
                AOS.refresh({ hard: true });
            }, 150);
        }
    });
}

// Show product detail
async function showProductDetail(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}`);
        const product = await response.json();

        const modal = document.getElementById('product-modal');
        const detail = document.getElementById('product-detail');
        
        const discountPercent = product.discount_percent || 0;
        const finalPrice = discountPercent > 0 ? product.price * (1 - discountPercent / 100) : product.price;
        
        detail.innerHTML = `
            <div class="product-detail-header">
            <h2>${product.name_fa}</h2>
                ${product.is_bestseller ? '<span class="product-badge bestseller"><i class="bi bi-star-fill"></i> پرفروش</span>' : ''}
                ${product.is_new_arrival ? '<span class="product-badge new"><i class="bi bi-sparkles"></i> جدید</span>' : ''}
                ${discountPercent > 0 ? `<span class="product-badge discount"><i class="bi bi-percent"></i> ${Math.round(discountPercent)}</span>` : ''}
            </div>
            <div class="product-detail-image">
                ${product.image_url ? 
                    `<img src="${product.image_url}" alt="${product.name_fa}">` : 
                    `<i class="bi bi-box-seam" style="font-size: 120px; color: var(--primary); opacity: 0.3;"></i>`
                }
            </div>
            <div class="product-detail-info">
                <p class="product-detail-description">${product.description_fa || 'بدون توضیحات'}</p>
                <div class="product-detail-price">
                    ${discountPercent > 0 ? `
                        <div class="price-original">${formatPrice(product.price)} تومان</div>
                        <div class="price-final">${formatPrice(finalPrice)} تومان</div>
                    ` : `
                        <div class="price-final">${formatPrice(product.price)} تومان</div>
                    `}
                </div>
                <div class="product-detail-meta">
                    <p><i class="bi bi-box"></i> <strong>موجودی:</strong> ${product.stock || 0}</p>
                    <p><i class="bi bi-folder"></i> <strong>دسته‌بندی:</strong> ${product.category_name_fa || 'بدون دسته‌بندی'}</p>
                </div>
                <button class="btn btn-primary w-100" onclick="addToCartWithPrice(${product.id}, ${finalPrice}); closeProductModal();">
                    <i class="bi bi-cart-plus"></i> افزودن به سبد خرید
                </button>
            </div>
        `;
        
        modal.classList.remove('hidden');
    } catch (error) {
        showAlert('خطا', 'خطا در دریافت اطلاعات محصول', 'error');
    }
}

function closeProductModal() {
    const modal = document.getElementById('product-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
        modal.style.pointerEvents = 'none';
        modal.style.opacity = '0';
        document.body.style.overflow = '';
    }
}

// Add to cart
async function addToCart(productId) {
    if (!authToken) {
        showAlert('نیاز به ورود', 'لطفاً ابتدا وارد حساب کاربری خود شوید', 'warning');
        return;
    }

    // Get product details to calculate final price
    try {
        const productResponse = await fetch(`${API_BASE}/products/${productId}`);
        const product = await productResponse.json();
        
        const discountPercent = product.discount_percent || 0;
        const finalPrice = discountPercent > 0 ? product.price * (1 - discountPercent / 100) : product.price;
        
        await addToCartWithPrice(productId, finalPrice);
    } catch (error) {
        showAlert('خطا', 'خطا در دریافت اطلاعات محصول', 'error');
    }
}

// Add to cart with specific price
async function addToCartWithPrice(productId, price) {
    if (!authToken) {
        showAlert('نیاز به ورود', 'لطفاً ابتدا وارد حساب کاربری خود شوید', 'warning');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ product_id: productId, quantity: 1, price: price })
        });

        if (response.ok) {
            loadCart();
            showAlert('موفق', 'محصول به سبد خرید اضافه شد', 'success');
        } else {
            showAlert('خطا', 'خطا در افزودن به سبد خرید', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Load cart
async function loadCart() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_BASE}/cart`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const cart = await response.json();
            displayCart(cart);
            updateCartBadge(cart.length);
        }
    } catch (error) {
        console.error('Error loading cart:', error);
    }
}

// Display cart
function displayCart(cartItems) {
    const container = document.getElementById('cart-items');
    if (!container) return;

    if (cartItems.length === 0) {
        container.innerHTML = '<div class="empty-state" data-aos="fade-up"><div class="empty-state-icon"><i class="bi bi-cart-x"></i></div><p>سبد خرید شما خالی است</p></div>';
        document.getElementById('cart-total-amount').textContent = '0 تومان';
        return;
    }

    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('cart-total-amount').textContent = formatPrice(total) + ' تومان';

    container.innerHTML = cartItems.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div><strong>${item.name_fa}</strong></div>
                <div>${formatPrice(item.price)} تومان</div>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-control">
                    <button class="quantity-btn" onclick="updateCartQuantity(${item.product_id}, ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateCartQuantity(${item.product_id}, ${item.quantity + 1})">+</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Update cart quantity
async function updateCartQuantity(productId, quantity) {
    if (quantity < 0) return;

    try {
        const response = await fetch(`${API_BASE}/cart/${productId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ quantity })
        });

        if (response.ok) {
            loadCart();
        }
    } catch (error) {
        console.error('Error updating cart:', error);
    }
}

// Update cart badge
function updateCartBadge(count) {
    const badge = document.getElementById('cart-badge');
    if (count > 0) {
        badge.textContent = count;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}


// Page navigation
function showPage(page, event) {
    currentPage = page;
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    
    // Show selected page
    document.getElementById(`${page}-page`).classList.remove('hidden');
    
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (event?.target) {
        event.target.closest('.nav-btn')?.classList.add('active');
    } else {
        // Find the button by page name
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            const icon = btn.querySelector('.nav-icon');
            if ((page === 'home' && icon?.textContent === '🏠') ||
                (page === 'store' && icon?.textContent === '🛍️') ||
                (page === 'profile' && icon?.textContent === '👤') ||
                (page === 'cart' && icon?.textContent === '🛒')) {
                btn.classList.add('active');
            }
        });
    }
    
    // Load page-specific data
    if (page === 'store') {
        if (!selectedCategoryId) {
            loadStoreCategories();
        } else {
            loadStoreProducts();
        }
    } else if (page === 'profile') {
        loadProfile();
    } else if (page === 'cart') {
        loadCart();
    } else if (page === 'tickets') {
        loadTickets();
    } else if (page === 'admin') {
        showAdminTab('products');
    }
}

// Admin tab switching
// Admin state
let adminSelectedCategoryId = null;
let adminSelectedCategoryName = null;

function showAdminTab(tab) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.add('hidden'));
    
    const tabs = document.querySelectorAll('.admin-tab');
    if (tab === 'products') {
        tabs[0].classList.add('active');
        document.getElementById('admin-products-tab').classList.remove('hidden');
        goToAdminHome();
    } else if (tab === 'categories') {
        tabs[1].classList.add('active');
        document.getElementById('admin-categories-tab').classList.remove('hidden');
        loadAdminCategories();
    } else if (tab === 'tickets') {
        tabs[2].classList.add('active');
        document.getElementById('admin-tickets-tab').classList.remove('hidden');
        loadAdminTickets();
    }
}

function goToAdminHome() {
    adminSelectedCategoryId = null;
    adminSelectedCategoryName = null;
    
    document.getElementById('admin-categories-view').classList.remove('hidden');
    document.getElementById('admin-products-view').classList.add('hidden');
    document.getElementById('admin-back-btn').style.display = 'none';
    
    loadAdminCategoriesForProducts();
}

function goToAdminCategories() {
    goToAdminHome();
}

function selectAdminCategory(categoryId, categoryName) {
    adminSelectedCategoryId = categoryId;
    adminSelectedCategoryName = categoryName;
    
    document.getElementById('admin-categories-view').classList.add('hidden');
    document.getElementById('admin-products-view').classList.remove('hidden');
    document.getElementById('admin-back-btn').style.display = 'block';
    
    document.getElementById('admin-selected-category-name').textContent = `محصولات ${categoryName}`;
    
    loadAdminProductsForCategory(categoryId);
}

async function loadAdminCategoriesForProducts() {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const categories = await response.json();
        
        const container = document.getElementById('admin-categories-grid');
        if (!container) return;
        
        if (categories.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i class="bi bi-folder-x"></i></div><p>دسته‌بندی‌ای وجود ندارد</p></div>';
            return;
        }
        
        container.innerHTML = categories.map((category, index) => `
            <div class="category-card" onclick="selectAdminCategory(${category.id}, '${category.name_fa}')" data-aos="zoom-in" data-aos-delay="${index * 100}">
                <div class="category-icon">
                    <i class="bi bi-folder-fill"></i>
                </div>
                <div class="category-name">${category.name_fa}</div>
                <div class="category-arrow">
                    <i class="bi bi-arrow-left"></i>
                </div>
            </div>
        `).join('');
        
        // Refresh AOS
        if (typeof AOS !== 'undefined') {
            setTimeout(() => AOS.refresh({ hard: true }), 150);
        }
    } catch (error) {
        console.error('Error loading admin categories:', error);
    }
}

async function loadAdminProductsForCategory(categoryId) {
    try {
        const response = await fetch(`${API_BASE}/products?category_id=${categoryId}`);
        const products = await response.json();
        
        const container = document.getElementById('admin-products-list');
        if (!container) return;
        
        if (products.length === 0) {
            container.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i class="bi bi-inbox"></i></div><p>محصولی در این دسته‌بندی وجود ندارد</p></div>';
            return;
        }
        
        container.innerHTML = products.map(product => `
            <div class="admin-product-item">
                <div>
                    <strong>${product.name_fa}</strong>
                    <div>${formatPrice(product.price)} تومان - موجودی: ${product.stock}</div>
                </div>
                <div class="admin-product-actions">
                    <button class="btn btn-edit" onclick="editProduct(${product.id})">ویرایش</button>
                    <button class="btn btn-danger" onclick="deleteProduct(${product.id})">حذف</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading admin products:', error);
    }
}

async function loadAdminTickets() {
    try {
        const response = await fetch(`${API_BASE}/admin/tickets`);
        const tickets = await response.json();
        
        const container = document.getElementById('admin-tickets-list');
        container.innerHTML = tickets.map(ticket => `
            <div class="ticket-card" onclick="showAdminTicketDetail(${ticket.id})">
                <div class="ticket-header">
                    <div>
                        <div class="ticket-number">${ticket.ticket_number}</div>
                        <div style="font-weight: 600; margin-top: 5px;">${ticket.subject}</div>
                        <div style="font-size: 12px; color: var(--text-secondary); margin-top: 5px;">
                            ${ticket.full_name || ticket.email}
                        </div>
                    </div>
                    <span class="ticket-status ${ticket.status}">${getStatusText(ticket.status)}</span>
                </div>
                ${ticket.order_number ? `<div class="order-number">سفارش: ${ticket.order_number}</div>` : ''}
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading admin tickets:', error);
    }
}

async function showAdminTicketDetail(ticketId) {
    try {
        const response = await fetch(`${API_BASE}/admin/tickets/${ticketId}`);
        const ticket = await response.json();
        
        const container = document.getElementById('admin-tickets-list');
        container.innerHTML = `
            <div style="margin-bottom: 20px;">
                <button onclick="loadAdminTickets()" class="btn btn-secondary">← بازگشت</button>
            </div>
            <div class="ticket-card">
                <div class="ticket-header">
                    <div>
                        <div class="ticket-number">${ticket.ticket_number}</div>
                        <h3 style="margin: 10px 0;">${ticket.subject}</h3>
                        <div style="font-size: 14px; color: var(--text-secondary);">
                            کاربر: ${ticket.full_name || ticket.email}
                        </div>
                    </div>
                    <span class="ticket-status ${ticket.status}">${getStatusText(ticket.status)}</span>
                </div>
                ${ticket.order_number ? `<div class="order-number">سفارش: ${ticket.order_number}</div>` : ''}
                <div style="margin: 20px 0;">
                    ${ticket.messages.map(msg => `
                        <div class="ticket-message ${msg.is_admin ? 'admin' : 'user'}">
                            <div style="font-weight: 600; margin-bottom: 8px;">
                                ${msg.is_admin ? '👨‍💼 شما' : '👤 کاربر'}
                            </div>
                            <div>${msg.message.replace(/\n/g, '<br>')}</div>
                            <div style="font-size: 12px; color: var(--text-secondary); margin-top: 8px;">
                                ${new Date(msg.created_at).toLocaleString('fa-IR')}
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="ticket-form">
                    <textarea id="admin-ticket-reply" placeholder="پاسخ خود را بنویسید..."></textarea>
                    <div style="display: flex; gap: 10px; margin-top: 10px;">
                        <button onclick="adminReplyToTicket(${ticketId})" class="btn btn-primary">ارسال پاسخ</button>
                        <button onclick="updateTicketStatus(${ticketId}, 'closed')" class="btn btn-danger">بستن تیکت</button>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        showAlert('خطا', 'خطا در دریافت اطلاعات تیکت', 'error');
    }
}

async function adminReplyToTicket(ticketId) {
    const message = document.getElementById('admin-ticket-reply').value;
    if (!message) {
        showAlert('خطا', 'لطفاً پیام را وارد کنید', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/admin/tickets/${ticketId}/reply`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ message })
        });
        
        if (response.ok) {
            showAlert('موفق', 'پاسخ با موفقیت ارسال شد', 'success');
            showAdminTicketDetail(ticketId);
        } else {
            showAlert('خطا', 'خطا در ارسال پاسخ', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function updateTicketStatus(ticketId, status) {
    try {
        const response = await fetch(`${API_BASE}/admin/tickets/${ticketId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            showAlert('موفق', 'وضعیت تیکت به‌روزرسانی شد', 'success');
            showAdminTicketDetail(ticketId);
        } else {
            showAlert('خطا', 'خطا در به‌روزرسانی وضعیت', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Load profile
async function loadProfile() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_BASE}/user/profile`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            const user = await response.json();
            document.getElementById('profile-name').value = user.full_name || '';
            document.getElementById('profile-phone').value = user.phone || '';
            document.getElementById('profile-address').value = user.address || '';
            document.getElementById('profile-balance').textContent = formatPrice(user.balance || 0) + ' تومان';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// Update profile
async function updateProfile() {
    // Only address can be changed
    const address = document.getElementById('profile-address').value;

    if (!address || address.trim() === '') {
        showAlert('خطا', 'لطفاً آدرس را وارد کنید', 'warning');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/user/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ address })
        });

        if (response.ok) {
            showAlert('موفق', 'اطلاعات با موفقیت به‌روزرسانی شد', 'success');
            loadProfile();
        } else {
            showAlert('خطا', 'خطا در به‌روزرسانی اطلاعات', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Logout
function logout() {
    showConfirm(
        'خروج از حساب',
        'آیا می‌خواهید از حساب کاربری خود خارج شوید؟',
        () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('isAdmin');
        authToken = null;
        currentUser = null;
        isAdmin = false;
        showAuthScreen();
    }
    );
}

// Delete account
async function deleteAccount() {
    showConfirm(
        'حذف حساب کاربری',
        'آیا از حذف کامل حساب کاربری خود اطمینان دارید؟ این عمل غیرقابل بازگشت است.',
        () => {
            showConfirm(
                'تأیید نهایی',
                'این عمل تمام اطلاعات شما را حذف خواهد کرد. آیا مطمئن هستید؟',
                () => {
                    performDeleteAccount();
                }
            );
        }
    );
}

async function performDeleteAccount() {

    try {
        const response = await fetch(`${API_BASE}/user/delete`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            showAlert('موفق', 'حساب کاربری شما با موفقیت حذف شد', 'success');
            localStorage.removeItem('authToken');
            localStorage.removeItem('isAdmin');
            authToken = null;
            currentUser = null;
            isAdmin = false;
            showAuthScreen();
        } else {
            const data = await response.json();
            showAlert('خطا', data.error || 'خطا در حذف حساب کاربری', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Admin functions
function showAddProductForm() {
    editingProductId = null;
    document.getElementById('product-form-title').textContent = 'افزودن محصول';
    clearProductForm();
    
    const modal = document.getElementById('product-form-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.cssText = `
            display: flex !important;
            visibility: visible !important;
            pointer-events: auto !important;
            opacity: 1 !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            z-index: 9999 !important;
            background: rgba(15, 23, 42, 0.7) !important;
            backdrop-filter: blur(8px) !important;
            padding: var(--spacing-md) !important;
        `;
        document.body.style.overflow = 'hidden';
    }
}

function clearProductForm() {
    document.getElementById('product-name-fa').value = '';
    document.getElementById('product-name-en').value = '';
    document.getElementById('product-desc-fa').value = '';
    document.getElementById('product-desc-en').value = '';
    document.getElementById('product-price').value = '';
    document.getElementById('product-discount').value = '0';
    document.getElementById('product-stock').value = '0';
    document.getElementById('product-category').value = '';
    document.getElementById('product-image').value = '';
    document.getElementById('product-bestseller').checked = false;
    document.getElementById('product-new-arrival').checked = false;
}

function closeProductFormModal() {
    const modal = document.getElementById('product-form-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
        modal.style.pointerEvents = 'none';
        modal.style.opacity = '0';
        document.body.style.overflow = '';
    }
}

async function saveProduct() {
    const product = {
        name_fa: document.getElementById('product-name-fa').value,
        name_en: document.getElementById('product-name-en').value,
        description_fa: document.getElementById('product-desc-fa').value,
        description_en: document.getElementById('product-desc-en').value,
        price: parseFloat(document.getElementById('product-price').value),
        discount_percent: parseFloat(document.getElementById('product-discount').value) || 0,
        stock: parseInt(document.getElementById('product-stock').value),
        category_id: document.getElementById('product-category').value || null,
        image_url: document.getElementById('product-image').value || null,
        is_bestseller: document.getElementById('product-bestseller').checked ? 1 : 0,
        is_new_arrival: document.getElementById('product-new-arrival').checked ? 1 : 0
    };

    if (!product.name_fa || !product.price) {
        showAlert('خطا', 'لطفاً نام و قیمت محصول را وارد کنید', 'warning');
        return;
    }

    try {
        const url = editingProductId 
            ? `${API_BASE}/admin/products/${editingProductId}`
            : `${API_BASE}/admin/products`;
        const method = editingProductId ? 'PUT' : 'POST';

        const headers = { 'Content-Type': 'application/json' };
        if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
        }

        const response = await fetch(url, {
            method,
            headers,
            body: JSON.stringify(product)
        });

        if (response.ok) {
            showAlert('موفق', 'محصول با موفقیت ذخیره شد', 'success');
            closeProductFormModal();
            loadAdminProducts();
            loadProducts();
            loadStoreCategories();
        } else {
            showAlert('خطا', 'خطا در ذخیره محصول', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function loadAdminProducts() {
    if (adminSelectedCategoryId) {
        loadAdminProductsForCategory(adminSelectedCategoryId);
    } else {
        goToAdminHome();
    }
}

async function editProduct(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}`);
        const product = await response.json();

        editingProductId = productId;
        document.getElementById('product-form-title').textContent = 'ویرایش محصول';
        document.getElementById('product-name-fa').value = product.name_fa || '';
        document.getElementById('product-name-en').value = product.name_en || '';
        document.getElementById('product-desc-fa').value = product.description_fa || '';
        document.getElementById('product-desc-en').value = product.description_en || '';
        document.getElementById('product-price').value = product.price || '';
        document.getElementById('product-discount').value = product.discount_percent || 0;
        document.getElementById('product-stock').value = product.stock || 0;
        document.getElementById('product-category').value = product.category_id || '';
        document.getElementById('product-image').value = product.image_url || '';
        document.getElementById('product-bestseller').checked = product.is_bestseller === 1;
        document.getElementById('product-new-arrival').checked = product.is_new_arrival === 1;

        const modal = document.getElementById('product-form-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.style.cssText = `
                display: flex !important;
                visibility: visible !important;
                pointer-events: auto !important;
                opacity: 1 !important;
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 100% !important;
                height: 100% !important;
                z-index: 9999 !important;
                background: rgba(15, 23, 42, 0.7) !important;
                backdrop-filter: blur(8px) !important;
                padding: var(--spacing-md) !important;
            `;
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        showAlert('خطا', 'خطا در دریافت اطلاعات محصول', 'error');
    }
}

async function deleteProduct(productId) {
    showConfirm(
        'حذف محصول',
        'آیا از حذف این محصول اطمینان دارید؟',
        () => {
            performDeleteProduct(productId);
        }
    );
}

async function performDeleteProduct(productId) {

    try {
        const headers = {};
        if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
        }

        const response = await fetch(`${API_BASE}/admin/products/${productId}`, {
            method: 'DELETE',
            headers
        });

        if (response.ok) {
            showAlert('موفق', 'محصول با موفقیت حذف شد', 'success');
            loadAdminProducts();
            loadProducts();
            loadStoreCategories();
        } else {
            showAlert('خطا', 'خطا در حذف محصول', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Category management functions
function showAddCategoryForm() {
    editingCategoryId = null;
    document.getElementById('category-form-title').textContent = 'افزودن دسته‌بندی';
    clearCategoryForm();
    
    const modal = document.getElementById('category-form-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.cssText = `
            display: flex !important;
            visibility: visible !important;
            pointer-events: auto !important;
            opacity: 1 !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            z-index: 9999 !important;
            background: rgba(15, 23, 42, 0.7) !important;
            backdrop-filter: blur(8px) !important;
            padding: var(--spacing-md) !important;
        `;
        document.body.style.overflow = 'hidden';
    }
}

function clearCategoryForm() {
    document.getElementById('category-name-fa').value = '';
    document.getElementById('category-name-en').value = '';
}

function closeCategoryFormModal() {
    const modal = document.getElementById('category-form-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
        modal.style.pointerEvents = 'none';
        modal.style.opacity = '0';
        document.body.style.overflow = '';
    }
}

async function saveCategory() {
    const category = {
        name_fa: document.getElementById('category-name-fa').value,
        name_en: document.getElementById('category-name-en').value || null
    };

    if (!category.name_fa) {
        showAlert('خطا', 'لطفاً نام دسته‌بندی را وارد کنید', 'warning');
        return;
    }

    try {
        const url = editingCategoryId 
            ? `${API_BASE}/admin/categories/${editingCategoryId}`
            : `${API_BASE}/admin/categories`;
        const method = editingCategoryId ? 'PUT' : 'POST';

        const headers = { 'Content-Type': 'application/json' };
        if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
        }

        const response = await fetch(url, {
            method,
            headers,
            body: JSON.stringify(category)
        });

        if (response.ok) {
            showAlert('موفق', 'دسته‌بندی با موفقیت ذخیره شد', 'success');
            closeCategoryFormModal();
            loadAdminCategories();
            loadCategories();
        } else {
            showAlert('خطا', 'خطا در ذخیره دسته‌بندی', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function loadAdminCategories() {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const categories = await response.json();

        const container = document.getElementById('admin-categories-list');
        container.innerHTML = categories.map(category => `
            <div class="admin-product-item">
                <div>
                    <strong>${category.name_fa}</strong>
                    ${category.name_en ? `<div>${category.name_en}</div>` : ''}
                </div>
                <div class="admin-product-actions">
                    <button class="btn btn-edit" onclick="editCategory(${category.id})">ویرایش</button>
                    <button class="btn btn-danger" onclick="deleteCategory(${category.id})">حذف</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading admin categories:', error);
    }
}

async function editCategory(categoryId) {
    try {
        const response = await fetch(`${API_BASE}/categories`);
        const categories = await response.json();
        const category = categories.find(c => c.id === categoryId);

        if (!category) {
            showAlert('خطا', 'دسته‌بندی یافت نشد', 'error');
            return;
        }

        editingCategoryId = categoryId;
        document.getElementById('category-form-title').textContent = 'ویرایش دسته‌بندی';
        document.getElementById('category-name-fa').value = category.name_fa || '';
        document.getElementById('category-name-en').value = category.name_en || '';

        const modal = document.getElementById('category-form-modal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.style.cssText = `
                display: flex !important;
                visibility: visible !important;
                pointer-events: auto !important;
                opacity: 1 !important;
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 100% !important;
                height: 100% !important;
                z-index: 9999 !important;
                background: rgba(15, 23, 42, 0.7) !important;
                backdrop-filter: blur(8px) !important;
                padding: var(--spacing-md) !important;
            `;
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        showAlert('خطا', 'خطا در دریافت اطلاعات دسته‌بندی', 'error');
    }
}

async function deleteCategory(categoryId) {
    showConfirm(
        'حذف دسته‌بندی',
        'آیا از حذف این دسته‌بندی اطمینان دارید؟',
        () => {
            performDeleteCategory(categoryId);
        }
    );
}

async function performDeleteCategory(categoryId) {

    try {
        const headers = {};
        if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
        }

        const response = await fetch(`${API_BASE}/admin/categories/${categoryId}`, {
            method: 'DELETE',
            headers
        });

        if (response.ok) {
            showAlert('موفق', 'دسته‌بندی و محصولات مرتبط با موفقیت حذف شدند', 'success');
            loadAdminCategories();
            loadAdminCategoriesForProducts();
            loadStoreCategories();
            loadCategories();
        } else {
            const data = await response.json();
            showAlert('خطا', data.error || 'خطا در حذف دسته‌بندی', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Resend verification code
let resendCooldown = 0;
async function resendVerificationCode() {
    const userId = document.getElementById('verify-form').getAttribute('data-user-id');
    if (!userId) return;
    
    if (resendCooldown > 0) {
        showAlert('صبر کنید', `لطفاً ${resendCooldown} ثانیه صبر کنید`, 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/resend-code`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: parseInt(userId) })
        });
        
        const data = await response.json();
        if (response.ok) {
            showAlert('موفق', 'کد تأیید مجدداً ارسال شد', 'success');
            resendCooldown = 60;
            const btn = document.getElementById('resend-code-btn');
            btn.disabled = true;
            
            const interval = setInterval(() => {
                resendCooldown--;
                if (resendCooldown <= 0) {
                    btn.disabled = false;
                    btn.textContent = 'ارسال مجدد کد';
                    clearInterval(interval);
                } else {
                    btn.textContent = `ارسال مجدد (${resendCooldown})`;
                }
            }, 1000);
        } else {
            showAlert('خطا', data.error || 'خطا در ارسال مجدد کد', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Ticket functions
async function loadTickets() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_BASE}/tickets`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const tickets = await response.json();
            displayTickets(tickets);
        }
    } catch (error) {
        console.error('Error loading tickets:', error);
    }
}

function displayTickets(tickets) {
    const container = document.getElementById('tickets-list');
    if (!container) return;
    
    if (tickets.length === 0) {
        container.innerHTML = '<div class="empty-state" data-aos="fade-up"><div class="empty-state-icon"><i class="bi bi-ticket-perforated"></i></div><p>تیکتی وجود ندارد</p></div>';
        return;
    }
    
    container.innerHTML = tickets.map((ticket, index) => `
        <div class="ticket-card" onclick="showTicketDetail(${ticket.id})" data-aos="fade-up" data-aos-delay="${index * 50}">
            <div class="ticket-header">
                <div>
                    <div class="ticket-number"><i class="bi bi-ticket-perforated"></i> ${ticket.ticket_number}</div>
                    <div style="font-weight: 600; margin-top: 5px;">${ticket.subject}</div>
                </div>
                <span class="ticket-status ${ticket.status}">${getStatusText(ticket.status)}</span>
            </div>
            ${ticket.order_number ? `<div class="order-number"><i class="bi bi-receipt"></i> سفارش: ${ticket.order_number}</div>` : ''}
            <div style="color: var(--text-secondary); font-size: 14px; margin-top: 10px; display: flex; align-items: center; gap: 6px;">
                <i class="bi bi-chat-dots"></i> ${ticket.message_count || 0} پیام
            </div>
        </div>
    `).join('');
}

function getStatusText(status) {
    const statusMap = {
        'open': 'باز',
        'in-progress': 'در حال بررسی',
        'closed': 'بسته'
    };
    return statusMap[status] || status;
}

function showCreateTicketForm() {
    const modal = document.getElementById('create-ticket-modal');
    if (!modal) {
        return;
    }
    
    // Remove hidden class - this should trigger CSS :not(.hidden) rule
    modal.classList.remove('hidden');
    
    // Force display to ensure it shows - override any CSS
    modal.style.cssText = `
        display: flex !important;
        visibility: visible !important;
        pointer-events: auto !important;
        opacity: 1 !important;
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100% !important;
        height: 100% !important;
        z-index: 9999 !important;
        background: rgba(15, 23, 42, 0.7) !important;
        backdrop-filter: blur(8px) !important;
        padding: var(--spacing-md) !important;
    `;
    
    // Remove any lingering Bootstrap backdrop
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach(backdrop => {
        backdrop.remove();
    });
    
    // Also remove modal-open class from body if present
    document.body.classList.remove('modal-open');
    document.body.style.paddingRight = '';
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
}

function closeCreateTicketModal() {
    const modal = document.getElementById('create-ticket-modal');
    if (modal) {
        modal.classList.add('hidden');
        // Force hide
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
        modal.style.pointerEvents = 'none';
        
        // Remove any lingering Bootstrap backdrop
        const backdrops = document.querySelectorAll('.modal-backdrop');
        backdrops.forEach(backdrop => {
            if (!backdrop.classList.contains('show')) {
                backdrop.remove();
            }
        });
    }
    document.getElementById('ticket-order-number').value = '';
    document.getElementById('ticket-subject').value = '';
    document.getElementById('ticket-message').value = '';
}

async function createTicket() {
    const orderNumber = document.getElementById('ticket-order-number').value;
    const subject = document.getElementById('ticket-subject').value;
    const message = document.getElementById('ticket-message').value;
    
    if (!subject || !message) {
        showAlert('خطا', 'لطفاً موضوع و پیام را وارد کنید', 'warning');
        return;
    }
    
    // Find order by number if provided
    let orderId = null;
    if (orderNumber) {
        try {
            const ordersResponse = await fetch(`${API_BASE}/orders`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (ordersResponse.ok) {
                const orders = await ordersResponse.json();
                const order = orders.find(o => o.order_number === orderNumber);
                if (order) orderId = order.id;
            }
        } catch (error) {
            console.error('Error finding order:', error);
        }
    }
    
    try {
        const response = await fetch(`${API_BASE}/tickets`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ order_id: orderId, subject, message })
        });
        
        const data = await response.json();
        if (response.ok) {
            showAlert('موفق', 'تیکت با موفقیت ایجاد شد', 'success');
            closeCreateTicketModal();
            loadTickets();
        } else {
            showAlert('خطا', data.error || 'خطا در ایجاد تیکت', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

async function showTicketDetail(ticketId) {
    try {
        const response = await fetch(`${API_BASE}/tickets/${ticketId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (response.ok) {
            const ticket = await response.json();
            displayTicketDetail(ticket);
            document.getElementById('ticket-detail-modal').classList.remove('hidden');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در دریافت اطلاعات تیکت', 'error');
    }
}

function displayTicketDetail(ticket) {
    const container = document.getElementById('ticket-detail-content');
    container.innerHTML = `
        <div class="ticket-header" data-aos="fade-down">
            <div>
                <div class="ticket-number"><i class="bi bi-ticket-perforated"></i> ${ticket.ticket_number}</div>
                <h3 style="margin: 10px 0;">${ticket.subject}</h3>
            </div>
            <span class="ticket-status ${ticket.status}">${getStatusText(ticket.status)}</span>
        </div>
        ${ticket.order_number ? `<div class="order-number" data-aos="fade-up"><i class="bi bi-receipt"></i> سفارش: ${ticket.order_number}</div>` : ''}
        <div id="ticket-messages" style="margin: 20px 0;">
            ${ticket.messages.map((msg, index) => `
                <div class="ticket-message ${msg.is_admin ? 'admin' : 'user'}" data-aos="fade-up" data-aos-delay="${index * 100}">
                    <div style="font-weight: 600; margin-bottom: 8px; display: flex; align-items: center; gap: 8px;">
                        ${msg.is_admin ? '<i class="bi bi-person-badge"></i> پشتیبانی' : '<i class="bi bi-person"></i> شما'}
                    </div>
                    <div>${msg.message.replace(/\n/g, '<br>')}</div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-top: 8px; display: flex; align-items: center; gap: 4px;">
                        <i class="bi bi-clock"></i> ${new Date(msg.created_at).toLocaleString('fa-IR')}
                    </div>
                </div>
            `).join('')}
        </div>
        ${ticket.status !== 'closed' ? `
            <div class="ticket-form" data-aos="fade-up">
                <textarea id="ticket-reply-message" placeholder="پاسخ خود را بنویسید..."></textarea>
                <button onclick="replyToTicket(${ticket.id})" class="btn btn-primary">
                    <i class="bi bi-send"></i> ارسال پاسخ
                </button>
            </div>
        ` : ''}
    `;
}

function closeTicketDetailModal() {
    const modal = document.getElementById('ticket-detail-modal');
    if (modal) {
        modal.classList.add('hidden');
        // Force hide
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
        modal.style.pointerEvents = 'none';
        
        // Remove any lingering Bootstrap backdrop
        const backdrops = document.querySelectorAll('.modal-backdrop');
        backdrops.forEach(backdrop => {
            if (!backdrop.classList.contains('show')) {
                backdrop.remove();
            }
        });
    }
}

async function replyToTicket(ticketId) {
    const message = document.getElementById('ticket-reply-message').value;
    if (!message) {
        showAlert('خطا', 'لطفاً پیام را وارد کنید', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/tickets/${ticketId}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ message })
        });
        
        if (response.ok) {
            document.getElementById('ticket-reply-message').value = '';
            showTicketDetail(ticketId);
        } else {
            showAlert('خطا', 'خطا در ارسال پیام', 'error');
        }
    } catch (error) {
        showAlert('خطا', 'خطا در ارتباط با سرور', 'error');
    }
}

// Update checkout to use Zarinpal
async function checkout() {
    if (!authToken) {
        showAlert('نیاز به ورود', 'لطفاً ابتدا وارد حساب کاربری خود شوید', 'warning');
        return;
    }
    
    showConfirm(
        'تسویه حساب',
        'آیا از تسویه حساب اطمینان دارید؟',
        () => {
            performCheckout();
        }
    );
}

async function performCheckout() {
    
    try {
        // Create order first
        const orderResponse = await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        const orderData = await orderResponse.json();
        if (!orderResponse.ok) {
            showAlert('خطا', orderData.error || 'خطا در ایجاد سفارش', 'error');
            console.error('Order creation error:', orderData);
            return;
        }
        
        // Use order data from response (no need to fetch again)
        const order = {
            order_id: orderData.order_id,
            order_number: orderData.order_number,
            total_amount: orderData.total_amount
        };
        
        // Request payment (callback_url will be set by server)
        const paymentResponse = await fetch(`${API_BASE}/payment/request`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
                order_id: order.order_id,
                amount: order.total_amount,
                description: `پرداخت سفارش ${order.order_number}`
                // callback_url is optional - server will set it automatically
            })
        });
        
        const paymentData = await paymentResponse.json();
        if (paymentResponse.ok && paymentData.payment_url) {
            // Clear cart before redirecting to payment
            loadCart();
            window.location.href = paymentData.payment_url;
        } else {
            showAlert('خطا', paymentData.error || 'خطا در ایجاد درخواست پرداخت', 'error');
            console.error('Payment request error:', paymentData);
        }
    } catch (error) {
        console.error('Checkout error:', error);
        showAlert('خطا', 'خطا در ارتباط با سرور: ' + error.message, 'error');
    }
}

// Utility functions
function formatPrice(price) {
    return new Intl.NumberFormat('fa-IR').format(price);
}

// Close modal on outside click
window.onclick = function(event) {
    const productModal = document.getElementById('product-modal');
    const formModal = document.getElementById('product-form-modal');
    const categoryFormModal = document.getElementById('category-form-modal');
    if (event.target === productModal) {
        productModal.classList.add('hidden');
    }
    if (event.target === formModal) {
        formModal.classList.add('hidden');
    }
    if (event.target === categoryFormModal) {
        categoryFormModal.classList.add('hidden');
    }
}

