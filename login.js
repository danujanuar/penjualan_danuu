// Simple authentication system
const DEMO_CREDENTIALS = {
    username: 'admin',
    password: 'admin123'
};

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('error-msg');
    const successMsg = document.getElementById('success-msg');
    const loginBtn = document.getElementById('login-btn');
    
    errorMsg.style.display = 'none';
    successMsg.style.display = 'none';
    
    // Show loading state
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Memuat...';
    
    // Simulate authentication delay
    setTimeout(() => {
        if (username === DEMO_CREDENTIALS.username && password === DEMO_CREDENTIALS.password) {
            // Set session/token in localStorage
            localStorage.setItem('adminToken', 'session_' + Date.now());
            localStorage.setItem('adminUsername', username);
            
            // Check if remember me is checked
            if (document.getElementById('remember').checked) {
                localStorage.setItem('rememberMe', 'true');
            }
            
            successMsg.textContent = '✓ Login berhasil! Mengalihkan...';
            successMsg.style.display = 'block';
            
            setTimeout(() => {
                window.location.href = 'products.html';
            }, 1500);
        } else {
            errorMsg.textContent = '✗ Username atau password salah!';
            errorMsg.style.display = 'block';
            
            // Reset button state
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Login';
            
            // Shake animation for error
            errorMsg.style.animation = 'shake 0.5s';
            setTimeout(() => {
                errorMsg.style.animation = '';
            }, 500);
        }
    }, 800);
});

// Check if already logged in
window.addEventListener('load', () => {
    if (localStorage.getItem('adminToken')) {
        window.location.href = 'products.html';
    }
    
    // Check if remember me was checked
    if (localStorage.getItem('rememberMe') === 'true') {
        document.getElementById('remember').checked = true;
    }
});

// Add shake animation
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);