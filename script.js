// =============================================
// GLOBAL VARIABLES
// =============================================
let transactions = [];
let saldo = 0;
let userData = {
    name: 'Pengguna',
    email: '',
    address: '',
    photo: null,
    joinDate: new Date().toLocaleDateString('id-ID')
};

// =============================================
// INITIALIZATION
// =============================================
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const currentPage = window.location.pathname.split('/').pop();
    
    if (!isLoggedIn && currentPage !== 'login.html' && currentPage !== 'register.html') {
        window.location.href = 'login.html';
        return;
    }
    
    if (isLoggedIn && (currentPage === 'login.html' || currentPage === 'register.html')) {
        window.location.href = 'index.html';
        return;
    }
    
    // Load data
    loadData();
    
    // Initialize page-specific functions
    if (currentPage === 'index.html' || currentPage === '') {
        initDashboard();
    } else if (currentPage === 'transaksi.html') {
        initTransaksi();
    } else if (currentPage === 'profil.html') {
        initProfil();
    }
        else if (currentPage === 'tukar.html') {
        initTukarSaldo();
    }

    
    // Initialize common features
    initMobileMenu();
    initDarkMode();
    initLogout();
});

// =============================================
// DATA MANAGEMENT
// =============================================
function loadData() {
    const savedTransactions = localStorage.getItem('transactions');
    const savedUserData = localStorage.getItem('userData');
    const savedSaldo = localStorage.getItem('saldo');

    if (savedTransactions) {
        transactions = JSON.parse(savedTransactions);
    }

    if (savedUserData) {
        userData = JSON.parse(savedUserData);
    }

    saldo = savedSaldo ? parseInt(savedSaldo) : 0;
}


function saveData() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('userData', JSON.stringify(userData));
    localStorage.setItem('saldo', saldo);

}

// =============================================
// UTILITY FUNCTIONS
// =============================================
function showToast(message, type) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.className = 'toast toast-' + type + ' show';
    
    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

// =============================================
// MOBILE MENU
// =============================================
function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    
    if (mobileMenuBtn && navMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!mobileMenuBtn.contains(e.target) && !navMenu.contains(e.target)) {
                navMenu.classList.remove('active');
            }
        });
    }
}

// =============================================
// DARK MODE
// =============================================
function initDarkMode() {
    const darkModeToggle = document.getElementById('darkModeToggle');
    
    // Check saved preference
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
    }
    
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const isDark = document.body.classList.contains('dark-mode');
            localStorage.setItem('darkMode', isDark);

            // 🔥 REDRAW CHART SAAT MODE BERUBAH
            if (document.getElementById('chartCanvas')) {
                updateChart();
            }
        });

    }
}

// =============================================
// LOGOUT
// =============================================
function initLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('Apakah Anda yakin ingin keluar?')) {
                localStorage.removeItem('isLoggedIn');
                window.location.href = 'login.html';
            }
        });
    }
}

// =============================================
// DASHBOARD FUNCTIONS
// =============================================
function initDashboard() {
    updateDashboardStats();
    updateChart();
    renderRecentTransactions();
}

function updateDashboardStats() {
    const totalSaldoEl = document.getElementById('totalSaldo');
    const totalBeratEl = document.getElementById('totalBerat');
    const totalTransaksiEl = document.getElementById('totalTransaksi');

    const saldoChangeEl = document.getElementById('saldoChange');
    const beratChangeEl = document.getElementById('beratChange');
    const transaksiChangeEl = document.getElementById('transaksiChange');

    const totalBerat = transactions.reduce((sum, t) => sum + t.berat, 0);
    const totalTransaksi = transactions.length;

    // ambil nilai lama
    const prevSaldo = parseInt(localStorage.getItem('prevSaldo')) || 0;
    const prevBerat = parseFloat(localStorage.getItem('prevBerat')) || 0;
    const prevTransaksi = parseInt(localStorage.getItem('prevTransaksi')) || 0;

    // === COUNT UP ===
    animateCount(totalSaldoEl, prevSaldo, saldo, 800, '');
    animateCount(totalBeratEl, prevBerat, totalBerat, 800, ' kg');
    animateCount(totalTransaksiEl, prevTransaksi, totalTransaksi, 800, '');

    // === INDIKATOR ===
    setIndicator(saldoChangeEl, saldo - prevSaldo, 'Rp');
    setIndicator(beratChangeEl, totalBerat - prevBerat, ' kg');
    setIndicator(transaksiChangeEl, totalTransaksi - prevTransaksi, '');

    // simpan nilai terakhir
    localStorage.setItem('prevSaldo', saldo);
    localStorage.setItem('prevBerat', totalBerat);
    localStorage.setItem('prevTransaksi', totalTransaksi);
}


function renderRecentTransactions() {
    const tbody = document.getElementById('recentTransactions');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Belum ada transaksi</td></tr>';
        return;
    }
    
    // Show last 5 transactions
    const recentTrans = transactions.slice(-5).reverse();
    
    recentTrans.forEach(t => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${t.tanggal}</td>
            <td>${t.jenis}</td>
            <td>${t.berat} kg</td>
            <td>${formatCurrency(t.total)}</td>
        `;
        tbody.appendChild(row);
    });
}

function updateChart() {
    const canvas = document.getElementById('chartCanvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = 350;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (transactions.length === 0) {
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text-muted');
        ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto';
        ctx.textAlign = 'center';
        ctx.fillText('Belum ada data transaksi', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    // Group by type
    const dataByType = {};
    transactions.forEach(t => {
        // 🔥 SKIP TRANSAKSI NON-SAMPAH
        if (t.jenis === 'Tukar Saldo') return;

        if (!dataByType[t.jenis]) {
            dataByType[t.jenis] = 0;
        }
        dataByType[t.jenis] += t.berat;
    });

    
    const labels = Object.keys(dataByType);
    const data = Object.values(dataByType);
    
    // Chart settings
    const padding = 50;
    const chartWidth = canvas.width - padding * 2;
    const chartHeight = canvas.height - padding * 2;
    const barWidth = Math.min((chartWidth / labels.length) - 20, 80);
    const maxValue = Math.max(...data);
    
    const primaryColor = '#10b981';
    const textColor = getComputedStyle(document.body)
    .getPropertyValue('--text-primary');

    
    // Draw bars
    labels.forEach((label, i) => {
        const value = data[i];
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + (i * (chartWidth / labels.length)) + ((chartWidth / labels.length) - barWidth) / 2;
        const y = canvas.height - padding - barHeight;
        
        // Bar
        ctx.fillStyle = primaryColor;
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Value on top
        ctx.fillStyle = textColor;
        ctx.font = '600 13px -apple-system';
        ctx.textAlign = 'center';
        ctx.fillText(value.toFixed(1) + ' kg', x + barWidth / 2, y - 8);

        ctx.font = '12px -apple-system';
        ctx.fillText(label, x + barWidth / 2, canvas.height - padding + 20);

    });
}

// Redraw chart on window resize
window.addEventListener('resize', () => {
    if (document.getElementById('chartCanvas')) {
        updateChart();
    }
});

// =============================================
// TRANSAKSI FUNCTIONS
// =============================================

function handleAddTransaksi(e) {
    e.preventDefault();

    const jenis = document.getElementById('jenisSampah').value;
    const berat = parseFloat(document.getElementById('beratSampah').value);
    const harga = parseFloat(document.getElementById('hargaSampah').value);

    if (isNaN(berat) || isNaN(harga)) {
        showToast('Berat dan harga wajib diisi', 'error');
        return;
    }

    const total = berat * harga;

    const transaction = {
        id: Date.now(),
        tanggal: new Date().toLocaleDateString('id-ID'),
        jenis,
        berat,
        harga,
        total
    };

    transactions.push(transaction);
    saldo += total;

    saveData();
    renderTransaksiTable();
    updateDashboardStats();
    updateProfilDisplay();
    updateChart();

    document.getElementById('transaksiForm').reset();
    document.getElementById('totalHarga').value = '';

    showToast('Transaksi berhasil ditambahkan!', 'success');
}

function initTransaksi() {
    renderTransaksiTable();
    
    const beratInput = document.getElementById('beratSampah');
    const hargaInput = document.getElementById('hargaSampah');
    const transaksiForm = document.getElementById('transaksiForm');
    
    if (beratInput) beratInput.addEventListener('input', calculateTotal);
    if (hargaInput) hargaInput.addEventListener('input', calculateTotal);
    
    if (transaksiForm) {
        transaksiForm.addEventListener('submit', handleAddTransaksi);
    }
}

function calculateTotal() {
    const berat = parseFloat(document.getElementById('beratSampah').value) || 0;
    const harga = parseFloat(document.getElementById('hargaSampah').value) || 0;
    const total = berat * harga;

    const totalInput = document.getElementById('totalHarga');
    if (totalInput) {
        totalInput.value = formatCurrency(total); // display only
    }
}

function renderTransaksiTable() {
    const tbody = document.getElementById('transaksiTableBody');
    const totalCount = document.getElementById('totalCount');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Belum ada transaksi</td></tr>';
        if (totalCount) totalCount.textContent = '0 transaksi';
        return;
    }
    
    if (totalCount) totalCount.textContent = transactions.length + ' transaksi';
    
    transactions.forEach((t, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${t.tanggal}</td>
            <td>${t.jenis}</td>
            <td>${t.berat} kg</td>
            <td>${formatCurrency(t.harga)}</td>
            <td style="color:${t.total < 0 ? '#ef4444' : 'inherit'}">
                ${formatCurrency(t.total)}
            </td>                                  
            <td>
                <button class="btn-delete" onclick="deleteTransaction(${t.id})">Hapus</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function deleteTransaction(id) {
    if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
    const trx = transactions.find(t => t.id === id);
    if (trx) saldo -= trx.total;

    transactions = transactions.filter(t => t.id !== id);
    saveData();

        renderTransaksiTable();
        showToast('Transaksi berhasil dihapus!', 'success');
        updateDashboardStats();
        updateProfilDisplay();
        updateChart();
    }
}

// Make deleteTransaction available globally
window.deleteTransaction = deleteTransaction;

// =============================================
// PROFIL FUNCTIONS
// =============================================
function initProfil() {
    updateProfilDisplay();
    
    const editProfilBtn = document.getElementById('btnEditProfil');
    const cancelEditBtn = document.getElementById('btnCancelEdit');
    const updateProfilForm = document.getElementById('updateProfilForm');
    const editFotoBtn = document.getElementById('editFotoBtn');
    const fotoInput = document.getElementById('fotoInput');
    
    if (editProfilBtn) {
        editProfilBtn.addEventListener('click', showEditForm);
    }
    
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', hideEditForm);
    }
    
    if (updateProfilForm) {
        updateProfilForm.addEventListener('submit', handleUpdateProfil);
    }
    
    if (editFotoBtn && fotoInput) {
        editFotoBtn.addEventListener('click', () => fotoInput.click());
        fotoInput.addEventListener('change', handlePhotoChange);
    }
}

function updateProfilDisplay() {
    const profilNama = document.getElementById('profilNama');
    const profilEmail = document.getElementById('profilEmail');
    const profilAlamat = document.getElementById('profilAlamat');
    const profilTanggal = document.getElementById('profilTanggal');
    const profilFoto = document.getElementById('profilFoto');

    if (profilNama) profilNama.textContent = userData.name;
    if (profilEmail) profilEmail.textContent = userData.email;
    if (profilAlamat) profilAlamat.textContent = userData.address;
    if (profilTanggal) profilTanggal.textContent = userData.joinDate;

    if (profilFoto) {
        profilFoto.src = userData.photo
            ? userData.photo
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name)}&background=10b981&color=fff&size=150`;
    }

    const profilTotalSaldo = document.getElementById('profilTotalSaldo');
    const profilTotalBerat = document.getElementById('profilTotalBerat');
    const profilTotalTransaksi = document.getElementById('profilTotalTransaksi');

    const totalBerat = transactions.reduce((sum, t) => sum + t.berat, 0);
    const totalTransaksi = transactions.length;

    if (profilTotalSaldo) profilTotalSaldo.textContent = formatCurrency(saldo);
    if (profilTotalBerat) profilTotalBerat.textContent = totalBerat.toFixed(1) + ' kg';
    if (profilTotalTransaksi) profilTotalTransaksi.textContent = totalTransaksi;
}


function showEditForm() {
    document.getElementById('profilInfoView').style.display = 'none';
    document.getElementById('profilEditForm').style.display = 'block';
    
    document.getElementById('editNama').value = userData.name;
    document.getElementById('editEmail').value = userData.email;
    document.getElementById('editAlamat').value = userData.address;
}

function hideEditForm() {
    document.getElementById('profilInfoView').style.display = 'block';
    document.getElementById('profilEditForm').style.display = 'none';
}

function handleUpdateProfil(e) {
    e.preventDefault();
    
    userData.name = document.getElementById('editNama').value;
    userData.email = document.getElementById('editEmail').value;
    userData.address = document.getElementById('editAlamat').value;
    
    saveData();
    updateProfilDisplay();
    hideEditForm();
    
    showToast('Profil berhasil diperbarui!', 'success');
}

function handlePhotoChange(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            userData.photo = event.target.result;
            document.getElementById('profilFoto').src = event.target.result;
            saveData();
            showToast('Foto profil berhasil diubah!', 'success');
        };
        reader.readAsDataURL(file);
    }
}
let currentSlide = 0;
const slides = document.querySelectorAll('.carousel-slide');

if (slides.length > 0) {
    setInterval(() => {
        moveSlide(1);
    }, 5000);
}


function showSlide(index) {
    if (!slides.length) return;

    slides.forEach(slide => slide.classList.remove('active'));

    currentSlide = index;
    if (currentSlide >= slides.length) currentSlide = 0;
    if (currentSlide < 0) currentSlide = slides.length - 1;

    slides[currentSlide].classList.add('active');
}


function moveSlide(step) {
    showSlide(currentSlide + step);
}

// Auto Slide setiap 5 detik
setInterval(() => {
    moveSlide(1);
}, 5000);

// =============================================
// TUKAR SALDO FUNCTIONS
// =============================================

let selectedMetode = 'E-Wallet';
let nominalTukar = 0;

function initTukarSaldo() {
    const saldoText = document.getElementById('saldoText');
    const nominalInput = document.getElementById('nominal');
    const metodeSelect = document.getElementById('metode');
    const summaryNominal = document.getElementById('summaryNominal');

    // kalau bukan halaman tukar.html → stop
    if (!saldoText || !nominalInput) return;

    // tampilkan saldo
    saldoText.textContent = formatCurrency(saldo);

    // input nominal
    nominalInput.addEventListener('input', (e) => {
        nominalTukar = parseInt(e.target.value) || 0;
        summaryNominal.textContent = formatCurrency(nominalTukar);
    });

    // pilih metode
    if (metodeSelect) {
        metodeSelect.addEventListener('change', (e) => {
            selectedMetode = e.target.value;
        });
    }
}

function tukarSaldo() {
    if (nominalTukar <= 0) {
        showToast('Masukkan nominal yang valid', 'error');
        return;
    }

    if (nominalTukar > saldo) {
        showToast('Saldo tidak mencukupi', 'error');
        return;
    }

    // Kurangi saldo
    saldo -= nominalTukar;

    // 🔥 TAMBAHKAN KE RIWAYAT TRANSAKSI
    const transaksiTukar = {
        id: Date.now(),
        tanggal: new Date().toLocaleDateString('id-ID'),
        jenis: 'Tukar Saldo',
        berat: 0,
        harga: 0,
        total: -nominalTukar,
        metode: selectedMetode
    };

    transactions.push(transaksiTukar);
    saveData();

    showToast(
        `Saldo berhasil ditukar ke ${selectedMetode} sebesar ${formatCurrency(nominalTukar)}`,
        'success'
    );

    // Reset UI
    document.getElementById('nominal').value = '';
    document.getElementById('summaryNominal').textContent = formatCurrency(0);
    document.getElementById('saldoText').textContent = formatCurrency(saldo);
    nominalTukar = 0;

    // Update UI lain kalau ada
    updateDashboardStats();
    renderRecentTransactions();
    updateChart();
}

function animateCount(element, start, end, duration, suffix = '') {
    if (!element) return;

    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const value = Math.floor(start + (end - start) * progress);

        element.textContent = value.toLocaleString('id-ID') + suffix;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

function setIndicator(element, diff, suffix) {
    if (!element) return;

    if (diff > 0) {
        element.textContent = `▲ +${diff}${suffix}`;
        element.className = 'stat-change positive';
    } else if (diff < 0) {
        element.textContent = `▼ ${diff}${suffix}`;
        element.className = 'stat-change negative';
    } else {
        element.textContent = '';
    }
}
