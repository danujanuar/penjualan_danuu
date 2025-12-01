// Enhanced page loader utility
document.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('page-loader');
  if (!loader) return;
  
  // Hide on initial load after small delay
  setTimeout(() => {
    loader.style.opacity = '0';
    loader.style.transition = 'opacity 0.5s ease';
    setTimeout(() => {
      loader.style.display = 'none';
    }, 500);
  }, 300);
  
  // Show loader on navigation (link clicks)
  document.body.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || a.target === '_blank') return;
    
    // Show loader with fade in effect
    loader.style.display = 'flex';
    loader.style.opacity = '0';
    setTimeout(() => {
      loader.style.opacity = '1';
      loader.style.transition = 'opacity 0.3s ease';
    }, 10);
  });
  
  // Handle form submissions
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form) return;
    
    // Check if form has navigation behavior
    const action = form.getAttribute('action');
    if (!action || action.startsWith('#') || action.startsWith('javascript:')) return;
    
    // Show loader with fade in effect
    loader.style.display = 'flex';
    loader.style.opacity = '0';
    setTimeout(() => {
      loader.style.opacity = '1';
      loader.style.transition = 'opacity 0.3s ease';
    }, 10);
  });
});