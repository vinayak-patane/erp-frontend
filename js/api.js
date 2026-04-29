/* ============================================================
   ERP System — API Helper & Utilities
   ============================================================ */

const API_BASE = 'http://localhost:8081/api';

// ── Auth helpers ───────────────────────────────────────────
const Auth = {
    getToken:   () => localStorage.getItem('erp_token'),
    getUser:    () => JSON.parse(localStorage.getItem('erp_user') || 'null'),
    isLoggedIn: () => !!localStorage.getItem('erp_token'),
    isAdmin:    () => Auth.getUser()?.role === 'ADMIN',

    save(data) {
        localStorage.setItem('erp_token', data.token);
        localStorage.setItem('erp_user', JSON.stringify({
            id: data.id, name: data.name,
            email: data.email, role: data.role
        }));
    },

    logout() {
        localStorage.removeItem('erp_token');
        localStorage.removeItem('erp_user');
        window.location.href = getBase() + 'pages/login.html';
    }
};

// ── Base path helper ───────────────────────────────────────
function getBase() {
    return window.location.pathname.includes('/pages/') ? '../' : '';
}

// ── Core fetch ─────────────────────────────────────────────
async function apiFetch(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const token = Auth.getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const res = await fetch(API_BASE + endpoint, {
        ...options, headers: { ...headers, ...(options.headers || {}) }
    });

    const data = await res.json();

    if (res.status === 401) { Auth.logout(); return; }
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
}

// ── API modules ────────────────────────────────────────────
const AuthAPI = {
    login:    b => apiFetch('/auth/login',    { method: 'POST', body: JSON.stringify(b) }),
    register: b => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(b) }),
};

const EmployeeAPI = {
    getAll:  (p = {}) => apiFetch('/employees?' + new URLSearchParams(p)),
    getById: id       => apiFetch('/employees/' + id),
    create:  b        => apiFetch('/employees',     { method: 'POST',   body: JSON.stringify(b) }),
    update:  (id, b)  => apiFetch('/employees/' + id, { method: 'PUT',  body: JSON.stringify(b) }),
    delete:  id       => apiFetch('/employees/' + id, { method: 'DELETE' }),
};

const DeptAPI = {
    getAll:  () => apiFetch('/departments'),
    create:  b  => apiFetch('/departments', { method: 'POST', body: JSON.stringify(b) }),
};

const InventoryAPI = {
    getAll:      ()       => apiFetch('/inventory'),
    getLowStock: ()       => apiFetch('/inventory/low-stock'),
    create:      b        => apiFetch('/inventory',      { method: 'POST',  body: JSON.stringify(b) }),
    update:      (id, b)  => apiFetch('/inventory/' + id, { method: 'PUT',  body: JSON.stringify(b) }),
    adjustStock: (id, b)  => apiFetch('/inventory/' + id + '/stock', { method: 'PATCH', body: JSON.stringify(b) }),
    delete:      id       => apiFetch('/inventory/' + id, { method: 'DELETE' }),
};

const InvoiceAPI = {
    getAll:       (p = 0) => apiFetch('/invoices?page=' + p),
    getById:      id      => apiFetch('/invoices/' + id),
    create:       b       => apiFetch('/invoices',          { method: 'POST',  body: JSON.stringify(b) }),
    updateStatus: (id, s) => apiFetch('/invoices/' + id + '/status?status=' + s, { method: 'PATCH' }),
    delete:       id      => apiFetch('/invoices/' + id,    { method: 'DELETE' }),
};

const LeaveAPI = {
    apply:      b       => apiFetch('/leaves/apply',          { method: 'POST',  body: JSON.stringify(b) }),
    applyFor:   (id, b) => apiFetch('/leaves/apply/' + id,    { method: 'POST',  body: JSON.stringify(b) }),
    getMy:      ()      => apiFetch('/leaves/my'),
    getAll:     ()      => apiFetch('/leaves/all'),
    getPending: ()      => apiFetch('/leaves/pending'),
    approve:    (id, b) => apiFetch('/leaves/' + id + '/approve', { method: 'PATCH', body: JSON.stringify(b || {}) }),
    reject:     (id, b) => apiFetch('/leaves/' + id + '/reject',  { method: 'PATCH', body: JSON.stringify(b || {}) }),
};

const DashboardAPI = {
    getStats: () => apiFetch('/dashboard'),
};

// ── Toast ──────────────────────────────────────────────────
function showToast(message, type = 'success') {
    let c = document.querySelector('.toast-container');
    if (!c) { c = document.createElement('div'); c.className = 'toast-container'; document.body.appendChild(c); }
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = message;
    c.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

// ── Sidebar renderer ───────────────────────────────────────
function renderSidebar(active = '') {
    const el = document.getElementById('sidebar');
    if (!el) return;
    const user = Auth.getUser();
    if (!user) { Auth.logout(); return; }
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const base = getBase();
    const isAdmin = Auth.isAdmin();

    const links = [
        { id: 'dashboard',  icon: '📊', label: 'Dashboard',  href: base + 'pages/dashboard.html', adminOnly: true },
        { id: 'employees',  icon: '👥', label: 'Employees',   href: base + 'pages/employees.html', adminOnly: false },
        { id: 'inventory',  icon: '📦', label: 'Inventory',   href: base + 'pages/inventory.html', adminOnly: true },
        { id: 'invoices',   icon: '🧾', label: 'Invoices',    href: base + 'pages/invoices.html',  adminOnly: true },
        { id: 'leaves',     icon: '🏖️', label: 'Leaves',      href: base + 'pages/leaves.html',    adminOnly: false },
    ];

    el.innerHTML = `
      <div class="sidebar-brand">
        <h2>⚡ ERP System</h2>
        <p>Enterprise Management</p>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-section-label">Main Menu</div>
        ${links.filter(l => !l.adminOnly || isAdmin).map(l => `
          <a href="${l.href}" class="nav-item ${active === l.id ? 'active' : ''}">
            <span class="nav-icon">${l.icon}</span>
            <span>${l.label}</span>
          </a>`).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="user-info">
          <div class="user-avatar">${initials}</div>
          <div>
            <div class="user-name">${user.name}</div>
            <div class="user-role">${user.role}</div>
          </div>
        </div>
        <button class="logout-btn" onclick="Auth.logout()">Sign Out</button>
      </div>`;
}

// ── Auth guard ─────────────────────────────────────────────
function requireLogin() {
    if (!Auth.isLoggedIn()) {
        window.location.href = getBase() + 'pages/login.html';
        return false;
    }
    return true;
}

function requireAdmin() {
    if (!Auth.isAdmin()) {
        window.location.href = getBase() + 'pages/leaves.html';
        return false;
    }
    return true;
}

// ── Formatters ─────────────────────────────────────────────
function formatCurrency(n) {
    return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
}

function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(d) {
    if (!d) return '—';
    return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// ── Spinner / empty helpers ────────────────────────────────
function showSpinner(id) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '<div class="spinner"></div>';
}

function showEmpty(id, icon, title, subtitle = '') {
    const el = document.getElementById(id);
    if (el) el.innerHTML = `
      <div class="empty-state">
        <div class="icon">${icon}</div>
        <h3>${title}</h3>
        ${subtitle ? `<p>${subtitle}</p>` : ''}
      </div>`;
}
