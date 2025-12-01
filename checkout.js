let allProducts = [];
let discountAmount = 0;
let couponDiscount = 0;

// Load all products on init
async function loadAllProducts() {
    try {
        const response = await fetch('api/api.php?action=get_products');
        if (!response.ok) throw new Error('Gagal mengambil produk');
        allProducts = await response.json();
    } catch (error) {
        console.error('Error:', error);
    }
}

// Display cart with enhanced features
function displayCart() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    updateCartBadge();

    if (cart.length === 0) {
        document.getElementById('empty-cart').style.display = 'block';
        document.getElementById('checkout-content').style.display = 'none';
        return;
    }

    document.getElementById('empty-cart').style.display = 'none';
    document.getElementById('checkout-content').style.display = 'grid';

    const cartHTML = cart.map(item => {
        const product = allProducts.find(p => p.id === item.id);
        if (!product) return '';

        const originalPrice = product.originalPrice || product.price * 1.2;
        const hasDiscount = originalPrice > product.price;
        const discount = hasDiscount ? originalPrice - product.price : 0;
        const subtotal = product.price * item.qty;
        const discountTotal = discount * item.qty;

        return `
            <div class="product-item" data-product-id="${product.id}">
                <div class="d-flex gap-3">
                    <img src="${product.image}" alt="${product.title}" class="product-img" 
                        onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23e5e7eb%22 width=%22100%22 height=%22100%22/%3E%3C/svg%3E'">
                    <div class="product-details">
                        <div class="product-badges">
                            <span class="product-category">${product.category}</span>
                            ${product.isNew ? '<span class="badge-new">Baru</span>' : ''}
                            ${hasDiscount ? '<span class="badge-sale">Diskon</span>' : ''}
                        </div>
                        <h3 class="product-title">${product.title}</h3>
                        <div class="product-price">
                            ${hasDiscount ? `<span class="price-original">${formatPrice(originalPrice)}</span>` : ''}
                            <span class="price-current">${formatPrice(product.price)}</span>
                            ${hasDiscount ? `<span class="price-discount">-${Math.round((discount/originalPrice)*100)}%</span>` : ''}
                        </div>
                        <div class="product-qty">
                            <div class="qty-control">
                                <button class="qty-btn" onclick="updateQuantity(${product.id}, -1)">
                                    <i class="bi bi-dash"></i>
                                </button>
                                <input type="number" class="qty-input" value="${item.qty}" min="1" max="999" 
                                    onchange="setQuantity(${product.id}, this.value)">
                                <button class="qty-btn" onclick="updateQuantity(${product.id}, 1)">
                                    <i class="bi bi-plus"></i>
                                </button>
                            </div>
                        </div>
                        <div class="product-subtotal">
                            Subtotal: ${formatPrice(subtotal)}
                            ${discountTotal > 0 ? `<br><small class="text-success">Hemat: ${formatPrice(discountTotal)}</small>` : ''}
                        </div>
                        <div class="mt-2">
                            <button class="remove-btn" onclick="removeFromCart(${product.id})">
                                <i class="bi bi-trash me-1"></i>Hapus
                            </button>
                            <button class="save-wishlist-btn" onclick="saveToWishlist(${product.id})">
                                <i class="bi bi-heart me-1"></i>Simpan
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('cart-items').innerHTML = cartHTML;
    updateSummary();
    updateFreeShippingProgress();
    loadRecommendations();
}

// Update quantity
function updateQuantity(productId, change) {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        item.qty = Math.max(1, item.qty + change);
        localStorage.setItem('cart', JSON.stringify(cart));
        displayCart();
    }
}

// Set quantity directly
function setQuantity(productId, qty) {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        item.qty = Math.max(1, parseInt(qty) || 1);
        localStorage.setItem('cart', JSON.stringify(cart));
        displayCart();
    }
}

// Remove from cart with animation
function removeFromCart(productId) {
    const productElement = document.querySelector(`[data-product-id="${productId}"]`);
    if (productElement) {
        productElement.style.transition = 'all 0.3s ease';
        productElement.style.opacity = '0';
        productElement.style.transform = 'translateX(-100%)';
        
        setTimeout(() => {
            let cart = JSON.parse(localStorage.getItem('cart')) || [];
            cart = cart.filter(item => item.id !== productId);
            localStorage.setItem('cart', JSON.stringify(cart));
            displayCart();
        }, 300);
    }
}

// Save to wishlist
function saveToWishlist(productId) {
    let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    if (!wishlist.includes(productId)) {
        wishlist.push(productId);
        localStorage.setItem('wishlist', JSON.stringify(wishlist));
        showNotification('Produk ditambahkan ke wishlist', 'success');
    } else {
        showNotification('Produk sudah ada di wishlist', 'info');
    }
}

// Clear cart
function clearCart() {
    if (confirm('Apakah Anda yakin ingin mengosongkan keranjang?')) {
        localStorage.removeItem('cart');
        displayCart();
        showNotification('Keranjang dikosongkan', 'success');
    }
}

// Update free shipping progress
function updateFreeShippingProgress() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const subtotal = cart.reduce((sum, item) => {
        const product = allProducts.find(p => p.id === item.id);
        return sum + (product ? product.price * item.qty : 0);
    }, 0);
    
    const freeShippingThreshold = 100000;
    const remaining = Math.max(0, freeShippingThreshold - subtotal);
    const progress = Math.min(100, (subtotal / freeShippingThreshold) * 100);
    
    const progressBar = document.getElementById('free-shipping-bar');
    const progressText = document.getElementById('free-shipping-text');
    const remainingAmount = document.getElementById('free-shipping-remaining');
    
    if (progressBar) {
        progressBar.style.width = `${progress}%`;
    }
    
    if (remainingAmount) {
        remainingAmount.textContent = formatPrice(remaining);
    }
    
    if (progressText) {
        if (remaining > 0) {
            progressText.innerHTML = `Tambah <strong>Rp ${formatPrice(remaining)}</strong> lagi untuk gratis ongkir!`;
        } else {
            progressText.innerHTML = '<i class="bi bi-check-circle me-1"></i><strong>Selamat! Anda mendapatkan gratis ongkir</strong>';
        }
    }
}

// Load product recommendations
function loadRecommendations() {
    const recommendations = allProducts
        .filter(p => !JSON.parse(localStorage.getItem('cart')).some(item => item.id === p.id))
        .sort(() => Math.random() - 0.5)
        .slice(0, 4);
    
    const recommendationGrid = document.getElementById('recommendation-grid');
    if (!recommendationGrid) return;
    
    if (recommendations.length === 0) {
        recommendationGrid.innerHTML = '<p class="text-muted text-center">Tidak ada rekomendasi saat ini</p>';
        return;
    }
    
    recommendationGrid.innerHTML = recommendations.map(product => `
        <div class="recommendation-card">
            <img src="${product.image}" alt="${product.title}" class="recommendation-img">
            <div class="recommendation-title">${product.title.substring(0, 30)}...</div>
            <div class="recommendation-price">${formatPrice(product.price)}</div>
            <button class="add-recommendation" onclick="addRecommendedProduct(${product.id})">
                <i class="bi bi-plus-circle me-1"></i>Tambah
            </button>
        </div>
    `).join('');
}

// Add recommended product to cart
function addRecommendedProduct(productId) {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({ id: productId, qty: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    displayCart();
    showNotification('Produk ditambahkan ke keranjang', 'success');
}

// Calculate totals with enhanced features
function calculateTotals() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const shipping = parseFloat(document.querySelector('input[name="shipping"]:checked').value) || 0;

    let subtotal = 0;
    let totalDiscount = 0;
    
    cart.forEach(item => {
        const product = allProducts.find(p => p.id === item.id);
        if (product) {
            const originalPrice = product.originalPrice || product.price * 1.2;
            subtotal += product.price * item.qty;
            totalDiscount += (originalPrice - product.price) * item.qty;
        }
    });

    const tax = Math.round(subtotal * 0.11);
    const total = subtotal + shipping + tax - couponDiscount;

    return { 
        subtotal, 
        shipping, 
        tax, 
        total, 
        discount: totalDiscount,
        couponDiscount
    };
}

// Update summary with enhanced features
function updateSummary() {
    const { subtotal, shipping, tax, total, discount, couponDiscount } = calculateTotals();

    document.getElementById('summary-subtotal').textContent = 'Rp ' + formatPrice(subtotal);
    document.getElementById('summary-discount').textContent = '-Rp ' + formatPrice(discount);
    document.getElementById('summary-shipping').textContent = 'Rp ' + formatPrice(shipping);
    document.getElementById('summary-tax').textContent = 'Rp ' + formatPrice(tax);
    document.getElementById('summary-total').textContent = formatPrice(total);
    
    // Update coupon row
    if (couponDiscount > 0) {
        document.getElementById('coupon-row').style.display = 'flex';
        document.getElementById('summary-coupon').textContent = '-Rp ' + formatPrice(couponDiscount);
    } else {
        document.getElementById('coupon-row').style.display = 'none';
    }
    
    // Update savings banner
    const totalSavings = discount + couponDiscount;
    const savingsBanner = document.getElementById('savings-banner');
    const savingsAmount = document.getElementById('savings-amount');
    
    if (totalSavings > 0) {
        if (savingsBanner) savingsBanner.style.display = 'block';
        if (savingsAmount) savingsAmount.textContent = formatPrice(totalSavings);
    } else {
        if (savingsBanner) savingsBanner.style.display = 'none';
    }
}

// Shipping change listener with visual feedback
document.querySelectorAll('input[name="shipping"]').forEach(radio => {
    radio.addEventListener('change', () => {
        // Update visual selection
        document.querySelectorAll('.shipping-option').forEach(option => {
            option.classList.remove('selected');
        });
        radio.closest('.shipping-option').classList.add('selected');
        
        updateSummary();
    });
});

// Payment method change listener with visual feedback
document.querySelectorAll('input[name="payment"]').forEach(radio => {
    radio.addEventListener('change', () => {
        // Update visual selection
        document.querySelectorAll('.payment-method').forEach(method => {
            method.classList.remove('selected');
        });
        radio.closest('.payment-method').classList.add('selected');
    });
});

// Enhanced coupon system
document.getElementById('apply-coupon-btn').addEventListener('click', () => {
    const couponCode = document.getElementById('coupon-code').value.trim().toUpperCase();
    const couponMessage = document.getElementById('coupon-message');
    
    if (!couponCode) {
        showCouponMessage('Masukkan kode kupon', 'danger');
        return;
    }
    
    // Enhanced coupon validation
    const coupons = {
        'DISKON10': { discount: 0.1, description: 'Diskon 10%' },
        'DISKON20': { discount: 0.2, description: 'Diskon 20%' },
        'ONGKIR': { discount: 10000, description: 'Diskon ongkir Rp 10.000' },
        'WELCOME': { discount: 0.15, description: 'Diskon 15% untuk pelanggan baru' }
    };
    
    const coupon = coupons[couponCode];
    
    if (coupon) {
        const cart = JSON.parse(localStorage.getItem('cart')) || [];
        let subtotal = 0;
        cart.forEach(item => {
            const product = allProducts.find(p => p.id === item.id);
            if (product) {
                subtotal += product.price * item.qty;
            }
        });
        
        if (typeof coupon.discount === 'number' && coupon.discount < 1) {
            couponDiscount = Math.round(subtotal * coupon.discount);
        } else {
            couponDiscount = coupon.discount;
        }
        
        showCouponMessage(`Kupon berhasil digunakan! ${coupon.description}`, 'success');
        document.getElementById('apply-coupon-btn').disabled = true;
        document.getElementById('coupon-code').disabled = true;
        updateSummary();
    } else {
        showCouponMessage('Kupon tidak valid', 'danger');
    }
});

// Show coupon message
function showCouponMessage(message, type) {
    const couponMessage = document.getElementById('coupon-message');
    couponMessage.className = `small mt-2 text-${type}`;
    couponMessage.textContent = message;
}

// Enhanced place order with validation
document.getElementById('place-order-btn').addEventListener('click', () => {
    const name = document.getElementById('customer-name').value.trim();
    const phone = document.getElementById('customer-phone').value.trim();
    const email = document.getElementById('customer-email').value.trim();
    const address = document.getElementById('customer-address').value.trim();
    const notes = document.getElementById('customer-notes').value.trim();

    // Enhanced validation
    if (!name || !phone || !address) {
        showNotification('Harap lengkapi semua data pengiriman (Nama, Telepon, Alamat)', 'danger');
        return;
    }

    if (!validatePhone(phone)) {
        showNotification('Nomor telepon tidak valid', 'danger');
        return;
    }

    if (email && !validateEmail(email)) {
        showNotification('Email tidak valid', 'danger');
        return;
    }

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        showNotification('Keranjang Anda kosong', 'danger');
        return;
    }

    const { subtotal, shipping, tax, total, discount, couponDiscount } = calculateTotals();
    const shipping_method = document.querySelector('input[name="shipping"]:checked').value;
    const payment_method = document.querySelector('input[name="payment"]:checked').value;

    // Create enhanced order summary
    const orderSummary = {
        customer: { name, phone, email, address, notes },
        items: cart.map(item => {
            const product = allProducts.find(p => p.id === item.id);
            const originalPrice = product.originalPrice || product.price * 1.2;
            return {
                id: item.id,
                title: product.title,
                price: product.price,
                originalPrice,
                qty: item.qty,
                subtotal: product.price * item.qty,
                discount: (originalPrice - product.price) * item.qty
            };
        }),
        totals: { 
            subtotal, 
            shipping, 
            tax, 
            total, 
            discount,
            couponDiscount,
            totalSavings: discount + couponDiscount
        },
        shipping_method,
        payment_method,
        date: new Date().toLocaleString('id-ID'),
        order_id: 'ORD-' + Date.now(),
        status: 'pending'
    };

    // Save order to localStorage
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    orders.push(orderSummary);
    localStorage.setItem('orders', JSON.stringify(orders));

    // Clear cart
    localStorage.removeItem('cart');
    updateCartBadge();

    // Show enhanced success message
    showNotification(`
        <div class="text-center">
            <i class="bi bi-check-circle-fill text-success" style="font-size: 3rem;"></i>
            <h5 class="mt-3">Pesanan Berhasil!</h5>
            <p class="mb-2">Nomor Pesanan: <strong>${orderSummary.order_id}</strong></p>
            <p class="mb-2">Total Pembayaran: <strong>Rp ${formatPrice(total)}</strong></p>
            <p class="mb-0">Total Hemat: <strong class="text-success">Rp ${formatPrice(orderSummary.totals.totalSavings)}</strong></p>
        </div>
    `, 'success', 5000);

    // Redirect to order confirmation after delay
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 5000);
});

// Validation helpers
function validatePhone(phone) {
    const phoneRegex = /^08[0-9]{9,12}$/;
    return phoneRegex.test(phone.replace(/[^0-9]/g, ''));
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Enhanced notification system
function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type === 'success' ? 'success' : type === 'danger' ? 'danger' : 'info'} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
    notification.style.zIndex = '9999';
    notification.style.minWidth = '300px';
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, duration);
}

// Update cart badge with animation
function updateCartBadge() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const total = cart.reduce((sum, item) => sum + item.qty, 0);
    const badge = document.getElementById('cart-count');
    
    if (total > 0) {
        badge.textContent = total;
        badge.style.display = 'inline-block';
        badge.classList.add('pulse');
    } else {
        badge.style.display = 'none';
        badge.classList.remove('pulse');
    }
}

// Format price with enhanced formatting
function formatPrice(price) {
    return new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}

// Load footer
async function loadFooter() {
    try {
        const response = await fetch('footer.html');
        document.getElementById('site-footer').innerHTML = await response.text();
    } catch (error) {
        console.error('Error loading footer:', error);
    }
}

// Initialize with enhanced features
Promise.all([loadAllProducts(), loadFooter()]).then(() => {
    displayCart();
    
    // Set initial visual selections
    document.querySelector('.shipping-option input:checked').closest('.shipping-option').classList.add('selected');
    document.querySelector('.payment-method input:checked').closest('.payment-method').classList.add('selected');
    
    // Add smooth scroll behavior
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Add input animations
    document.querySelectorAll('.form-control').forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            if (!this.value) {
                this.parentElement.classList.remove('focused');
            }
        });
    });
});