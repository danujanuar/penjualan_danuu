let allProducts = [];
let currentProduct = null;
let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];

// Get product ID from URL
const urlParams = new URLSearchParams(window.location.search);
const productId = parseInt(urlParams.get('id'));

if (!productId) {
    window.location.href = 'index.html';
}

// Load all products
async function loadAllProducts() {
    try {
        const response = await fetch('api/api.php?action=get_products');
        if (!response.ok) throw new Error('Gagal mengambil produk');
        allProducts = await response.json();
        currentProduct = allProducts.find(p => p.id === productId);
        
        if (!currentProduct) {
            window.location.href = 'index.html';
            return;
        }
        
        displayProduct();
        displayRelatedProducts();
        displayReviews();
        loadFooter();
        updateWishlistButton();
    } catch (error) {
        console.error('Error:', error);
        document.querySelector('main').innerHTML = '<div class="alert alert-danger">Gagal memuat produk</div>';
    }
}

// Display product detail
function displayProduct() {
    if (!currentProduct) return;
    
    document.title = currentProduct.title + ' - Toko Saya';
    document.getElementById('breadcrumb-product').textContent = currentProduct.title;
    document.getElementById('product-id').textContent = currentProduct.id;
    document.getElementById('product-title').textContent = currentProduct.title;
    document.getElementById('product-price').textContent = formatPrice(currentProduct.price);
    document.getElementById('product-category').textContent = currentProduct.category;
    document.getElementById('product-description').textContent = currentProduct.description;
    document.getElementById('product-full-description').textContent = currentProduct.description || 'Tidak ada deskripsi lengkap untuk produk ini.';
    document.getElementById('product-image').src = currentProduct.image;
    document.getElementById('product-image').alt = currentProduct.title;
    document.getElementById('spec-category').textContent = currentProduct.category;
    
    // Add image thumbnails
    const thumbnailsContainer = document.getElementById('image-thumbnails');
    if (currentProduct.images && currentProduct.images.length > 1) {
        thumbnailsContainer.innerHTML = currentProduct.images.map((img, index) => `
            <img src="${img}" alt="${currentProduct.title} ${index + 1}" class="thumbnail ${index === 0 ? 'active' : ''}" onclick="changeImage(${index})">
        `).join('');
    } else {
        thumbnailsContainer.style.display = 'none';
    }
    
    // Update stock status
    updateStockStatus();
    
    // Add product badge if available
    if (currentProduct.badge) {
        document.getElementById('product-badge').textContent = currentProduct.badge;
    } else {
        document.getElementById('product-badge').style.display = 'none';
    }
}

// Update stock status
function updateStockStatus() {
    const stockElement = document.getElementById('stock-status');
    const stock = currentProduct.stock || 10;
    
    if (stock > 5) {
        stockElement.textContent = 'Tersedia';
        stockElement.className = 'stock-indicator in-stock';
    } else if (stock > 0) {
        stockElement.textContent = `Tersisa ${stock} produk`;
        stockElement.className = 'stock-indicator low-stock';
    } else {
        stockElement.textContent = 'Habis';
        stockElement.className = 'stock-indicator out-of-stock';
        document.getElementById('add-to-cart-btn').disabled = true;
        document.getElementById('buy-now-btn').disabled = true;
    }
}

// Change main image
function changeImage(index) {
    const images = currentProduct.images || [currentProduct.image];
    document.getElementById('product-image').src = images[index];
    
    // Update thumbnail active state
    document.querySelectorAll('.thumbnail').forEach((thumb, i) => {
        if (i === index) {
            thumb.classList.add('active');
        } else {
            thumb.classList.remove('active');
        }
    });
}

// Display related products
function displayRelatedProducts() {
    if (!currentProduct) return;

    const related = allProducts
        .filter(p => p.category === currentProduct.category && p.id !== productId)
        .slice(0, 4);

    if (related.length === 0) {
        document.getElementById('related-products').innerHTML = '<div class="col-12 text-center text-muted py-4">Tidak ada produk terkait</div>';
        return;
    }

    document.getElementById('related-products').innerHTML = related.map(p => `
        <div class="col-md-6 col-lg-3 mb-4">
            <div class="card related-card h-100 border-0 shadow-sm">
                <img src="${p.image}" class="card-img-top" alt="${p.title}" style="height:200px;object-fit:cover">
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title" style="font-size:0.95rem">${p.title}</h5>
                    <p class="text-muted small flex-grow-1">${p.description.substring(0, 80)}...</p>
                    <p class="price-main mb-3">Rp ${formatPrice(p.price)}</p>
                    <a href="product-detail.html?id=${p.id}" class="btn btn-sm btn-outline-primary">
                        <i class="bi bi-eye me-1"></i>Lihat Detail
                    </a>
                </div>
            </div>
        </div>
    `).join('');
}

// Display reviews
function displayReviews() {
    const reviewsContainer = document.getElementById('reviews-list');
    
    // Sample reviews (in real app, this would come from API)
    const reviews = [
        {
            name: 'Andi Pratama',
            date: '2 hari yang lalu',
            rating: 5,
            text: 'Produk sangat bagus, sesuai dengan deskripsi. Pengiriman cepat dan packing aman.',
            avatar: 'https://picsum.photos/seed/review1/40/40.jpg'
        },
        {
            name: 'Siti Nurhaliza',
            date: '1 minggu yang lalu',
            rating: 4,
            text: 'Kualitas produk baik, harga terjangkau. Sedikit ada kendala pada pengiriman tapi overall puas.',
            avatar: 'https://picsum.photos/seed/review2/40/40.jpg'
        },
        {
            name: 'Budi Santoso',
            date: '2 minggu yang lalu',
            rating: 5,
            text: 'Mantap! Produk original dan harga lebih murah dari toko lain. Recommended seller!',
            avatar: 'https://picsum.photos/seed/review3/40/40.jpg'
        }
    ];
    
    reviewsContainer.innerHTML = reviews.map(review => `
        <div class="review-item">
            <div class="review-header">
                <img src="${review.avatar}" alt="${review.name}" class="review-avatar">
                <div>
                    <div class="review-name">${review.name}</div>
                    <div class="review-date">${review.date}</div>
                </div>
            </div>
            <div class="review-rating">
                ${generateStars(review.rating)}
            </div>
            <div class="review-text">${review.text}</div>
        </div>
    `).join('');
}

// Generate star rating HTML
function generateStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            stars += '<i class="bi bi-star-fill"></i>';
        } else if (i - 0.5 <= rating) {
            stars += '<i class="bi bi-star-half"></i>';
        } else {
            stars += '<i class="bi bi-star"></i>';
        }
    }
    return stars;
}

// Format price
function formatPrice(price) {
    return new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}

// Quantity controls
document.getElementById('decrease-qty').addEventListener('click', () => {
    const qtyInput = document.getElementById('quantity');
    if (qtyInput.value > 1) {
        qtyInput.value = parseInt(qtyInput.value) - 1;
    }
});

document.getElementById('increase-qty').addEventListener('click', () => {
    const qtyInput = document.getElementById('quantity');
    const maxQty = currentProduct.stock || 999;
    if (qtyInput.value < maxQty) {
        qtyInput.value = parseInt(qtyInput.value) + 1;
    }
});

// Add to cart
document.getElementById('add-to-cart-btn').addEventListener('click', () => {
    if (!currentProduct) return;
    
    const quantity = parseInt(document.getElementById('quantity').value);
    
    if (quantity < 1) return;

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.qty += quantity;
    } else {
        cart.push({ id: productId, qty: quantity });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();

    // Show success message
    const btn = document.getElementById('add-to-cart-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Ditambahkan ke Keranjang!';
    btn.disabled = true;
    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }, 2000);
});

// Buy now
document.getElementById('buy-now-btn').addEventListener('click', () => {
    if (!currentProduct) return;
    
    const quantity = parseInt(document.getElementById('quantity').value);
    
    if (quantity < 1) return;

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.qty += quantity;
    } else {
        cart.push({ id: productId, qty: quantity });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    
    // Redirect to checkout
    window.location.href = 'checkout.html';
});

// Wishlist functionality
document.getElementById('wishlist-btn').addEventListener('click', () => {
    if (!currentProduct) return;
    
    const isInWishlist = wishlist.includes(productId);
    
    if (isInWishlist) {
        wishlist = wishlist.filter(id => id !== productId);
        document.getElementById('wishlist-btn').classList.remove('active');
        document.getElementById('wishlist-btn').innerHTML = '<i class="bi bi-heart"></i>';
    } else {
        wishlist.push(productId);
        document.getElementById('wishlist-btn').classList.add('active');
        document.getElementById('wishlist-btn').innerHTML = '<i class="bi bi-heart-fill"></i>';
    }
    
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
});

// Update wishlist button state
function updateWishlistButton() {
    if (wishlist.includes(productId)) {
        document.getElementById('wishlist-btn').classList.add('active');
        document.getElementById('wishlist-btn').innerHTML = '<i class="bi bi-heart-fill"></i>';
    }
}

// Share functionality
document.querySelectorAll('.share-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const url = window.location.href;
        const title = currentProduct.title;
        
        if (btn.querySelector('.bi-facebook')) {
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
        } else if (btn.querySelector('.bi-twitter')) {
            window.open(`https://twitter.com/intent/tweet?url=${url}&text=${title}`, '_blank');
        } else if (btn.querySelector('.bi-whatsapp')) {
            window.open(`https://wa.me/?text=${title} ${url}`, '_blank');
        } else if (btn.querySelector('.bi-link-45deg')) {
            navigator.clipboard.writeText(url);
            btn.innerHTML = '<i class="bi bi-check"></i>';
            setTimeout(() => {
                btn.innerHTML = '<i class="bi bi-link-45deg"></i>';
            }, 2000);
        }
    });
});

// Review form submission
document.getElementById('review-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('review-name').value;
    const rating = document.getElementById('review-rating').value;
    const text = document.getElementById('review-text').value;
    
    // Add new review to the list
    const reviewsContainer = document.getElementById('reviews-list');
    const newReview = document.createElement('div');
    newReview.className = 'review-item';
    newReview.innerHTML = `
        <div class="review-header">
            <img src="https://picsum.photos/seed/${name}/40/40.jpg" alt="${name}" class="review-avatar">
            <div>
                <div class="review-name">${name}</div>
                <div class="review-date">Baru saja</div>
            </div>
        </div>
        <div class="review-rating">
            ${generateStars(parseInt(rating))}
        </div>
        <div class="review-text">${text}</div>
    `;
    
    reviewsContainer.insertBefore(newReview, reviewsContainer.firstChild);
    
    // Reset form
    document.getElementById('review-form').reset();
    
    // Show success message
    const alert = document.createElement('div');
    alert.className = 'alert alert-success-custom alert-custom';
    alert.innerHTML = '<i class="bi bi-check-circle me-2"></i>Ulasan Anda telah ditambahkan!';
    document.getElementById('review-form').prepend(alert);
    
    setTimeout(() => {
        alert.remove();
    }, 3000);
});

// Update cart badge
function updateCartBadge() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const total = cart.reduce((sum, item) => sum + item.qty, 0);
    const badge = document.getElementById('cart-count');
    if (total > 0) {
        badge.textContent = total;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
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

// Initialize
updateCartBadge();
loadAllProducts();