document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('add-product-form');
    const feedbackDiv = document.getElementById('form-feedback');
    const submitBtn = document.getElementById('submit-btn');
    const submitText = document.getElementById('submit-text');
    const submitSpinner = document.getElementById('submit-spinner');

    if (!form) return; // Check if form exists to prevent errors

    form.addEventListener('submit', async (e) => {
        e.preventDefault(); // Mencegah form melakukan submit standar

        // Tampilkan status loading
        submitBtn.disabled = true;
        submitText.textContent = 'Menyimpan...';
        submitSpinner.classList.remove('hidden');
        feedbackDiv.textContent = '';
        feedbackDiv.className = 'text-sm';

        // Kumpulkan data dari form
        const formData = new FormData(form);
        const productData = Object.fromEntries(formData.entries());

        // Konversi harga ke tipe number
        productData.price = parseFloat(productData.price);

        try {
            const response = await fetch('api/api.php?action=add_product', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(productData),
            });

            if (!response.ok) {
                throw new Error(`Server responded with ${response.status}`);
            }

            const result = await response.json();

            if (result.success || result.id) {
                feedbackDiv.textContent = result.success || 'Produk berhasil ditambahkan!';
                feedbackDiv.classList.add('text-success');
                form.reset(); // Kosongkan form setelah berhasil
                
                // Tambahkan animasi sukses
                feedbackDiv.style.opacity = '0';
                setTimeout(() => {
                    feedbackDiv.style.transition = 'opacity 0.5s';
                    feedbackDiv.style.opacity = '1';
                }, 100);
            } else {
                throw new Error(result.error || 'Terjadi kesalahan yang tidak diketahui.');
            }
        } catch (error) {
            feedbackDiv.textContent = `Error: ${error.message}`;
            feedbackDiv.classList.add('text-danger');
            
            // Tambahkan animasi error
            feedbackDiv.style.opacity = '0';
            setTimeout(() => {
                feedbackDiv.style.transition = 'opacity 0.5s';
                feedbackDiv.style.opacity = '1';
            }, 100);
        } finally {
            // Kembalikan tombol ke state normal
            submitBtn.disabled = false;
            submitText.textContent = 'Tambah Produk';
            submitSpinner.classList.add('hidden');
        }
    });
});