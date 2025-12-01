const productModal = new bootstrap.Modal(document.getElementById('productModal'));
const productForm = document.getElementById('product-form');
const productsTable = document.getElementById('products-table');
const alertContainer = document.getElementById('alert-container');
let products = [];
let filteredProducts = [];
let currentPage = 1;
const itemsPerPage = 10;
let selectedProducts = new Set();

// Check authentication on load
function checkAuth() {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
}

// Load all products
async function loadProducts() {
    try {
        const response = await fetch('api/api.php?action=get_products');
        if (!response.ok) throw new Error('Gagal mengambil produk');
        products = await response.json();
        filteredProducts = [...products];
        renderProducts();
        updateStatistics();
    } catch (error) {
        showAlert('error', 'Gagal memuat produk: ' + error.message);
        productsTable.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-danger">Gagal memuat produk</td></tr>';
    }
}

// Update statistics
function updateStatistics() {
    const totalProducts = products.length;
    const activeProducts = products.filter(p => p.active !== false).length;
    const lowStock = products.filter(p => (p.stock || 0) <= 5).length;
    const totalValue = products.reduce((sum, p) => sum + (p.price * (p.stock || 0)), 0);
    
    document.getElementById('total-products').textContent = totalProducts;
    document.getElementById('active-products').textContent = activeProducts;
    document.getElementById('low-stock').textContent = lowStock;
    document.getElementById('total-value').textContent = formatPrice(totalValue);
}

// Render products table
function renderProducts() {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedProducts = filteredProducts.slice(start, end);
    
    if (filteredProducts.length === 0) {
        document.getElementById('empty-state').style.display = 'block';
        document.querySelector('.table-responsive').style.display = 'none';
        document.querySelector('.pagination-container').style.display = 'none';
        return;
    }
    
    document.getElementById('empty-state').style.display = 'none';
    document.querySelector('.table-responsive').style.display = 'block';
    document.querySelector('.pagination-container').style.display = 'flex';
    
    productsTable.innerHTML = paginatedProducts.map(product => {
        const stock = product.stock || 0;
        const stockClass = stock === 0 ? 'stock-out' : stock <= 5 ? 'stock-low' : 'stock-ok';
        const statusClass = product.active !== false ? 'status-active' : 'status-inactive';
        const statusText = product.active !== false ? 'Aktif' : 'Tidak Aktif';
        
        return `
            <tr>
                <td>
                    <input type="checkbox" class="form-check-input product-checkbox" value="${product.id}" 
                        ${selectedProducts.has(product.id) ? 'checked' : ''}>
                </td>
                <td>#${product.id}</td>
                <td>
                    <img src="${product.image}" alt="${product.title}" class="product-img-thumb" 
                        onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23e5e7eb%22 width=%2250%22 height=%2250%22/%3E%3C/svg%3E'">
                </td>
                <td class="product-title-cell" title="${product.title}">${product.title}</td>
                <td><span class="badge bg-info text-dark badge-category">${product.category}</span></td>
                <td class="price-cell">Rp ${formatPrice(product.price)}</td>
                <td class="stock-cell ${stockClass}">${stock}</td>
                <td><span class="product-status ${statusClass}">${statusText}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="btn btn-sm btn-warning" onclick="editProduct(${product.id})" title="Edit">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-info" onclick="duplicateProduct(${product.id})" title="Duplikat">
                            <i class="bi bi-files"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})" title="Hapus">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    updatePagination();
    updateBulkActions();
}

// Update pagination
function updatePagination() {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const pagination = document.getElementById('pagination');
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage - 1})">
                <i class="bi bi-chevron-left"></i>
            </a>
        </li>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            paginationHTML += `
                <li class="page-item ${i === currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
                </li>
            `;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            paginationHTML += `
                <li class="page-item disabled">
                    <a class="page-link" href="#">...</a>
                </li>
            `;
        }
    }
    
    // Next button
    paginationHTML += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage + 1})">
                <i class="bi bi-chevron-right"></i>
            </a>
        </li>
    `;
    
    pagination.innerHTML = paginationHTML;
    
    // Update pagination info
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = Math.min(currentPage * itemsPerPage, filteredProducts.length);
    document.getElementById('showing-start').textContent = start;
    document.getElementById('showing-end').textContent = end;
    document.getElementById('total-items').textContent = filteredProducts.length;
}

// Change page
function changePage(page) {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderProducts();
}

// Format price
function formatPrice(price) {
    return new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}

// Add product
productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const productId = document.getElementById('product-id').value;
    const data = {
        title: document.getElementById('product-title').value,
        price: parseFloat(document.getElementById('product-price').value),
        stock: parseInt(document.getElementById('product-stock').value),
        category: document.getElementById('product-category').value,
        sku: document.getElementById('product-sku').value,
        image: document.getElementById('product-image').value,
        description: document.getElementById('product-description').value,
        active: document.getElementById('product-active').checked
    };

    try {
        let response;
        if (productId) {
            data.id = productId;
            response = await fetch('api/api.php?action=update_product', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        } else {
            response = await fetch('api/api.php?action=add_product', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(data)
            });
        }

        if (!response.ok) throw new Error('Gagal menyimpan produk');
        const result = await response.json();
        
        if (result.success || result.id) {
            showAlert('success', productId ? 'Produk berhasil diperbarui' : 'Produk berhasil ditambahkan');
            productForm.reset();
            document.getElementById('product-id').value = '';
            document.getElementById('modal-title').textContent = 'Tambah Produk';
            document.getElementById('btn-submit-text').textContent = 'Simpan';
            productModal.hide();
            loadProducts();
        } else {
            showAlert('error', result.message || 'Gagal menyimpan produk');
        }
    } catch (error) {
        showAlert('error', 'Error: ' + error.message);
    }
});

// Edit product
function editProduct(id) {
    const product = products.find(p => p.id == id);
    if (!product) return;

    document.getElementById('product-id').value = product.id;
    document.getElementById('product-title').value = product.title;
    document.getElementById('product-price').value = product.price;
    document.getElementById('product-stock').value = product.stock || 0;
    document.getElementById('product-category').value = product.category;
    document.getElementById('product-sku').value = product.sku || `PRD${product.id}`;
    document.getElementById('product-image').value = product.image;
    document.getElementById('product-description').value = product.description;
    document.getElementById('product-active').checked = product.active !== false;
    document.getElementById('modal-title').textContent = 'Edit Produk';
    document.getElementById('btn-submit-text').textContent = 'Update';
    productModal.show();
}

// Duplicate product
function duplicateProduct(id) {
    const product = products.find(p => p.id == id);
    if (!product) return;
    
    const duplicatedProduct = {
        ...product,
        title: product.title + ' (Copy)',
        sku: (product.sku || `PRD${product.id}`) + '-COPY'
    };
    
    document.getElementById('product-id').value = '';
    document.getElementById('product-title').value = duplicatedProduct.title;
    document.getElementById('product-price').value = duplicatedProduct.price;
    document.getElementById('product-stock').value = duplicatedProduct.stock || 0;
    document.getElementById('product-category').value = duplicatedProduct.category;
    document.getElementById('product-sku').value = duplicatedProduct.sku;
    document.getElementById('product-image').value = duplicatedProduct.image;
    document.getElementById('product-description').value = duplicatedProduct.description;
    document.getElementById('product-active').checked = duplicatedProduct.active !== false;
    document.getElementById('modal-title').textContent = 'Duplikat Produk';
    document.getElementById('btn-submit-text').textContent = 'Simpan';
    productModal.show();
}

// Delete product
async function deleteProduct(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus produk ini?')) return;

    try {
        const response = await fetch('api/api.php?action=delete_product', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({id})
        });

        if (!response.ok) throw new Error('Gagal menghapus produk');
        const result = await response.json();

        if (result.success) {
            showAlert('success', 'Produk berhasil dihapus');
            loadProducts();
        } else {
            showAlert('error', result.message || 'Gagal menghapus produk');
        }
    } catch (error) {
        showAlert('error', 'Error: ' + error.message);
    }
}

// Filter products
function filterProducts(filter) {
    switch(filter) {
        case 'active':
            filteredProducts = products.filter(p => p.active !== false);
            break;
        case 'inactive':
            filteredProducts = products.filter(p => p.active === false);
            break;
        case 'lowstock':
            filteredProducts = products.filter(p => (p.stock || 0) <= 5);
            break;
        default:
            filteredProducts = [...products];
    }
    currentPage = 1;
    renderProducts();
}

// Search products
document.getElementById('search-input').addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    if (searchTerm === '') {
        filteredProducts = [...products];
    } else {
        filteredProducts = products.filter(p => 
            p.title.toLowerCase().includes(searchTerm) ||
            p.category.toLowerCase().includes(searchTerm) ||
            (p.sku && p.sku.toLowerCase().includes(searchTerm))
        );
    }
    currentPage = 1;
    renderProducts();
});

// Bulk actions
function updateBulkActions() {
    const checkboxes = document.querySelectorAll('.product-checkbox:checked');
    const bulkActions = document.getElementById('bulk-actions');
    
    if (checkboxes.length > 0) {
        bulkActions.style.display = 'flex';
        document.getElementById('selected-count').textContent = `${checkboxes.length} produk dipilih`;
    } else {
        bulkActions.style.display = 'none';
    }
}

// Select all products
document.getElementById('select-all-header').addEventListener('change', (e) => {
    const checkboxes = document.querySelectorAll('.product-checkbox');
    checkboxes.forEach(cb => {
        cb.checked = e.target.checked;
        if (e.target.checked) {
            selectedProducts.add(parseInt(cb.value));
        } else {
            selectedProducts.delete(parseInt(cb.value));
        }
    });
    updateBulkActions();
});

// Individual checkbox change
document.addEventListener('change', (e) => {
    if (e.target.classList.contains('product-checkbox')) {
        if (e.target.checked) {
            selectedProducts.add(parseInt(e.target.value));
        } else {
            selectedProducts.delete(parseInt(e.target.value));
        }
        updateBulkActions();
    }
});

// Apply bulk action
function applyBulkAction() {
    const action = document.getElementById('bulk-action-select').value;
    if (!action) return;
    
    if (!confirm(`Apakah Anda yakin ingin ${action} produk yang dipilih?`)) return;
    
    const selectedIds = Array.from(selectedProducts);
    
    selectedIds.forEach(id => {
        const product = products.find(p => p.id === id);
        if (!product) return;
        
        switch(action) {
            case 'activate':
                product.active = true;
                break;
            case 'deactivate':
                product.active = false;
                break;
            case 'delete':
                // In real app, this would call API
                break;
        }
    });
    
    if (action === 'delete') {
        products = products.filter(p => !selectedIds.includes(p.id));
    }
    
    selectedProducts.clear();
    document.getElementById('bulk-action-select').value = '';
    loadProducts();
    showAlert('success', `Aksi ${action} berhasil diterapkan`);
}

// Export functions
function exportToCSV() {
    const csvContent = [
        ['ID', 'SKU', 'Nama', 'Kategori', 'Harga', 'Stok', 'Status'],
        ...filteredProducts.map(p => [
            p.id,
            p.sku || `PRD${p.id}`,
            p.title,
            p.category,
            p.price,
            p.stock || 0,
            p.active !== false ? 'Aktif' : 'Tidak Aktif'
        ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products.csv';
    a.click();
    window.URL.revokeObjectURL(url);
}

function exportToPDF() {
    // In real app, this would use a PDF library like jsPDF
    showAlert('info', 'Fitur export PDF akan segera tersedia');
}

// Show alert
function showAlert(type, message) {
    const alertHTML = `
        <div class="alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show" role="alert">
            <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2"></i>${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    alertContainer.innerHTML = alertHTML;
    setTimeout(() => alertContainer.innerHTML = '', 5000);
}

// Logout
document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUsername');
    window.location.href = 'login.html';
});

// Reset form when modal is closed
document.getElementById('productModal').addEventListener('hidden.bs.modal', () => {
    productForm.reset();
    document.getElementById('product-id').value = '';
    document.getElementById('modal-title').textContent = 'Tambah Produk';
    document.getElementById('btn-submit-text').textContent = 'Simpan';
});

// Initialize
checkAuth();
loadProducts();