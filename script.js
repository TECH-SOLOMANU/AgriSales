// Global Variables
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let products = [];
const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
const cartCountElements = document.querySelectorAll('.cart-count');
const productGrids = document.querySelectorAll('.product-grid');
const cartItemsContainer = document.querySelector('.cart-items');
const cartSummaryContainer = document.querySelector('.cart-summary');
const checkoutForm = document.querySelector('.checkout-form');
const orderSummaryContainer = document.querySelector('.order-summary');
const filterBtn = document.querySelector('.filter-btn');
const searchInput = document.querySelector('.search-container input');
const searchBtn = document.querySelector('.search-container button');

// Initialize the app
document.addEventListener('DOMContentLoaded', async function() {
    try {
        await loadProductsFromBackend();
        updateCartCount();
        
        if (productGrids.length > 0) {
            loadProducts();
        }
        
        if (cartItemsContainer) {
            loadCartPage();
        }
        
        if (checkoutForm) {
            setupCheckoutPage();
        }
        
        if (document.querySelector('.product-detail')) {
            await setupProductDetailPage();
        }
        
        // Event listeners for filters
        if (filterBtn) {
            filterBtn.addEventListener('click', applyFilters);
        }
        
        if (searchBtn) {
            searchBtn.addEventListener('click', applySearch);
        }
        
        // Enter key for search
        if (searchInput) {
            searchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    applySearch();
                }
            });
        }
        
        setupTabs();
        setupFAQ();
    } catch (error) {
        console.error('Initialization error:', error);
        showToast('Failed to load application data', 'error');
    }
});

// ======================
// PRODUCT FUNCTIONS
// ======================

async function loadProductsFromBackend() {
    try {
        // Show loading state
        productGrids.forEach(grid => {
            grid.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading products...</div>';
        });
        
        const response = await fetch(`${API_BASE_URL}/products`);
        if (!response.ok) throw new Error('Failed to fetch products');
        const apiProducts = await response.json();
        
        // Transform API data to match frontend structure
        products = apiProducts.map(product => ({
            _id: product._id,
            name: product.name,
            category: product.category,
            price: product.price,
            description: product.description,
            image: product.image || 'default-product.jpg',
            stock: product.stock,
            // Frontend-specific properties
            originalPrice: calculateOriginalPrice(product.price),
            rating: 4.5, // Default rating
            reviews: Math.floor(Math.random() * 50) + 10, // Random reviews between 10-60
            cropType: getCropType(product.name),
            benefits: [
                'High yield',
                'Disease resistant',
                'Premium quality'
            ]
        }));
    } catch (error) {
        console.error('Failed to load products:', error);
        showToast('Using sample data - backend unavailable', 'warning');
        products = getSampleProducts();
        
        // Show error state
        productGrids.forEach(grid => {
            grid.innerHTML = '<div class="loading-error"><i class="fas fa-exclamation-triangle"></i> Failed to load products</div>';
        });
    }
}

function calculateOriginalPrice(price) {
    // Add 10-30% to create a "discount"
    const multiplier = 1 + (Math.random() * 0.2 + 0.1);
    return parseFloat((price * multiplier).toFixed(2));
}

function getCropType(productName) {
    const name = productName.toLowerCase();
    if (name.includes('wheat')) return 'wheat';
    if (name.includes('rice')) return 'rice';
    if (name.includes('corn')) return 'corn';
    if (name.includes('vegetable') || name.includes('tomato') || name.includes('potato')) return 'vegetables';
    if (name.includes('fruit') || name.includes('apple') || name.includes('orange')) return 'fruits';
    return 'all';
}

function getSampleProducts() {
    return [
        {
            _id: '1',
            name: 'Premium Wheat Seeds',
            category: 'seeds',
            price: 12.99,
            originalPrice: 15.99,
            image: 'wheat-seeds.jpg',
            rating: 4.5,
            reviews: 128,
            description: 'High yield wheat seeds resistant to common diseases',
            cropType: 'wheat',
            stock: 100,
            benefits: ['High yield', 'Disease resistant', 'Suitable for all soil types']
        },
        {
            _id: '2',
            name: 'Organic Vegetable Pesticide',
            category: 'pesticides',
            price: 24.99,
            originalPrice: 29.99,
            image: 'organic-pesticide.jpg',
            rating: 4.2,
            reviews: 86,
            description: 'Eco-friendly pesticide for vegetable crops',
            cropType: 'vegetables',
            stock: 45,
            benefits: ['Organic', 'Safe for beneficial insects', 'Fast acting']
        },
        {
            _id: '3',
            name: 'NPK Fertilizer 20-20-20',
            category: 'fertilizers',
            price: 18.50,
            originalPrice: 22.00,
            image: 'npk-fertilizer.jpg',
            rating: 4.7,
            reviews: 210,
            description: 'Balanced fertilizer for all crop types',
            cropType: 'all',
            stock: 75,
            benefits: ['Balanced nutrition', 'Water soluble', 'Promotes growth']
        }
    ];
}

function loadProducts() {
    productGrids.forEach(grid => {
        grid.innerHTML = '';
        
        const urlParams = new URLSearchParams(window.location.search);
        const category = urlParams.get('category') || 'all';
        const cropType = urlParams.get('cropType') || 'all';
        const searchQuery = urlParams.get('search') || '';
        const sort = urlParams.get('sort') || 'popular';
        
        let filteredProducts = [...products];
        
        // Apply filters
        if (category !== 'all') {
            filteredProducts = filteredProducts.filter(p => p.category === category);
        }
        
        if (cropType !== 'all') {
            filteredProducts = filteredProducts.filter(p => p.cropType === cropType || p.cropType === 'all');
        }
        
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filteredProducts = filteredProducts.filter(p => 
                p.name.toLowerCase().includes(query) || 
                p.description.toLowerCase().includes(query)
            );
        }
        
        // Apply sorting
        switch (sort) {
            case 'price-low':
                filteredProducts.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                filteredProducts.sort((a, b) => b.price - a.price);
                break;
            case 'rating':
                filteredProducts.sort((a, b) => b.rating - a.rating);
                break;
            default: // 'popular'
                filteredProducts.sort((a, b) => b.reviews - a.reviews);
        }
        
        if (filteredProducts.length === 0) {
            grid.innerHTML = '<p class="no-products">No products found matching your criteria.</p>';
            return;
        }
        
        filteredProducts.forEach(product => {
            grid.appendChild(createProductCard(product));
        });
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <img src="images/${product.image}" alt="${product.name}" onerror="this.src='images/product-placeholder.jpg'">
        <div class="product-info">
            <h3>${product.name}</h3>
            <div class="rating">
                ${generateStarRating(product.rating)} (${product.reviews})
            </div>
            <div class="price">
                $${product.price.toFixed(2)}
                ${product.originalPrice ? `<span class="original-price">$${product.originalPrice.toFixed(2)}</span>` : ''}
                ${product.originalPrice ? `<span class="discount">${Math.round((1 - product.price / product.originalPrice) * 100)}% off</span>` : ''}
            </div>
            <div class="stock">${product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</div>
            <button class="btn add-to-cart" data-id="${product._id}" ${product.stock <= 0 ? 'disabled' : ''}>
                ${product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
            </button>
        </div>
    `;
    
    card.addEventListener('click', function(e) {
        if (!e.target.classList.contains('add-to-cart')) {
            window.location.href = `product-detail.html?id=${product._id}`;
        }
    });
    
    const addToCartBtn = card.querySelector('.add-to-cart');
    addToCartBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        addToCart(product._id);
    });
    
    return card;
}

function applyFilters() {
    const category = document.getElementById('category').value;
    const cropType = document.getElementById('crop-type').value;
    const sort = document.getElementById('sort').value;
    
    // Build URL with query parameters
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (cropType !== 'all') params.set('cropType', cropType);
    params.set('sort', sort);
    
    window.location.href = `products.html?${params.toString()}`;
}

function applySearch() {
    const searchQuery = searchInput.value.trim();
    if (searchQuery) {
        window.location.href = `products.html?search=${encodeURIComponent(searchQuery)}`;
    } else {
        window.location.href = 'products.html';
    }
}

// ======================
// CART FUNCTIONS
// ======================

function addToCart(productId) {
    const product = products.find(p => p._id === productId);
    if (!product || product.stock <= 0) return;
    
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            showToast(`Only ${product.stock} available in stock`, 'warning');
            return;
        }
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: productId,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }
    
    updateCart();
    showToast(`${product.name} added to cart`, 'success');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCart();
    showToast('Item removed from cart', 'info');
}

function updateCartItemQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (!item) return;
    
    const product = products.find(p => p._id === productId);
    const newQuantity = item.quantity + change;
    
    if (newQuantity < 1) return;
    if (product && newQuantity > product.stock) {
        showToast(`Only ${product.stock} available in stock`, 'warning');
        return;
    }
    
    item.quantity = newQuantity;
    updateCart();
}

function updateCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    
    if (cartItemsContainer) {
        loadCartPage();
    }
    
    if (orderSummaryContainer) {
        loadOrderSummary();
    }
}

function updateCartCount() {
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    cartCountElements.forEach(el => {
        el.textContent = count;
    });
}

function loadCartPage() {
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
                <a href="products.html" class="btn">Browse Products</a>
            </div>
        `;
        cartSummaryContainer.innerHTML = '';
        return;
    }
    
    cartItemsContainer.innerHTML = '';
    cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <img src="images/${item.image}" alt="${item.name}" class="cart-item-img" onerror="this.src='images/product-placeholder.jpg'">
            <div class="cart-item-details">
                <h3>${item.name}</h3>
                <div class="cart-item-price">$${item.price.toFixed(2)}</div>
                <div class="cart-item-actions">
                    <button class="quantity-btn minus" data-id="${item.id}"><i class="fas fa-minus"></i></button>
                    <input type="number" class="cart-item-quantity" value="${item.quantity}" min="1">
                    <button class="quantity-btn plus" data-id="${item.id}"><i class="fas fa-plus"></i></button>
                    <button class="remove-item" data-id="${item.id}"><i class="fas fa-trash"></i> Remove</button>
                </div>
            </div>
            <div class="cart-item-total">$${(item.price * item.quantity).toFixed(2)}</div>
        `;
        cartItemsContainer.appendChild(cartItem);
    });
    
    // Add event listeners
    document.querySelectorAll('.minus').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            updateCartItemQuantity(id, -1);
        });
    });
    
    document.querySelectorAll('.plus').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            updateCartItemQuantity(id, 1);
        });
    });
    
    document.querySelectorAll('.remove-item').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = this.getAttribute('data-id');
            removeFromCart(id);
        });
    });
    
    document.querySelectorAll('.cart-item-quantity').forEach(input => {
        input.addEventListener('change', function() {
            const id = this.closest('.cart-item-actions').querySelector('.minus').getAttribute('data-id');
            const newQuantity = parseInt(this.value);
            
            if (newQuantity > 0) {
                const item = cart.find(item => item.id === id);
                if (item) {
                    const product = products.find(p => p._id === id);
                    if (product && newQuantity > product.stock) {
                        showToast(`Only ${product.stock} available in stock`, 'warning');
                        this.value = product.stock;
                        item.quantity = product.stock;
                    } else {
                        item.quantity = newQuantity;
                    }
                    updateCart();
                }
            } else {
                this.value = 1;
            }
        });
    });
    
    // Load cart summary
    const { subtotal, shipping, tax, total } = calculateOrderTotals();
    
    cartSummaryContainer.innerHTML = `
        <h2>Order Summary</h2>
        <div class="summary-row">
            <span>Subtotal</span>
            <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="summary-row">
            <span>Shipping</span>
            <span>${shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
        </div>
        <div class="summary-row">
            <span>Tax</span>
            <span>$${tax.toFixed(2)}</span>
        </div>
        <div class="summary-row summary-total">
            <span>Total</span>
            <span>$${total.toFixed(2)}</span>
        </div>
        <a href="checkout.html" class="btn checkout-btn">Proceed to Checkout</a>
    `;
}

// ======================
// CHECKOUT FUNCTIONS
// ======================

function setupCheckoutPage() {
    if (cart.length === 0) {
        window.location.href = 'products.html';
        return;
    }
    
    loadOrderSummary();
    
    // Payment method selection
    document.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', function() {
            document.querySelectorAll('.payment-method').forEach(m => {
                m.classList.remove('active');
            });
            this.classList.add('active');
            this.querySelector('input').checked = true;
        });
    });
    
    // Form submission
    checkoutForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = this.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        
        const formData = new FormData(this);
        const orderData = {
            customer: {
                name: formData.get('full-name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                address: formData.get('address'),
                city: formData.get('city'),
                state: formData.get('state'),
                zip: formData.get('zip'),
                country: formData.get('country')
            },
            paymentMethod: formData.get('payment'),
            items: cart,
            ...calculateOrderTotals()
        };
        
        try {
            const order = await submitOrder(orderData);
            window.location.href = `order-confirmation.html?id=${order._id}`;
        } catch (error) {
            console.error('Order submission error:', error);
            showToast('Order failed: ' + error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Place Order';
        }
    });
}

async function submitOrder(orderData) {
    const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            customer: orderData.customer,
            items: orderData.items.map(item => ({
                product: item.id,
                quantity: item.quantity,
                price: item.price
            })),
            totalAmount: orderData.total,
            paymentMethod: orderData.paymentMethod,
            status: 'pending'
        })
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Order submission failed');
    }
    
    // Clear cart after successful order
    cart = [];
    updateCart();
    
    return await response.json();
}

function loadOrderSummary() {
    const { subtotal, shipping, tax, total } = calculateOrderTotals();
    
    orderSummaryContainer.innerHTML = `
        <h2>Order Summary</h2>
        ${cart.map(item => `
            <div class="order-item">
                <img src="images/products/${item.image}" alt="${item.name}" class="order-item-img" onerror="this.src='images/product-placeholder.jpg'">
                <div class="order-item-details">
                    <div class="order-item-name">${item.name}</div>
                    <div>${item.quantity} × $${item.price.toFixed(2)}</div>
                </div>
                <div class="order-item-price">$${(item.price * item.quantity).toFixed(2)}</div>
            </div>
        `).join('')}
        <div class="summary-row">
            <span>Subtotal</span>
            <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="summary-row">
            <span>Shipping</span>
            <span>${shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
        </div>
        <div class="summary-row">
            <span>Tax</span>
            <span>$${tax.toFixed(2)}</span>
        </div>
        <div class="summary-row summary-total">
            <span>Total</span>
            <span>$${total.toFixed(2)}</span>
        </div>
    `;
}

function calculateOrderTotals() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal > 50 ? 0 : 5.99;
    const tax = subtotal * 0.08;
    const total = subtotal + shipping + tax;
    
    return { subtotal, shipping, tax, total };
}

// ======================
// PRODUCT DETAIL PAGE
// ======================

async function setupProductDetailPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (!productId) {
        window.location.href = 'products.html';
        return;
    }
    
    try {
        const product = await fetchProductDetails(productId);
        if (!product) {
            window.location.href = 'products.html';
            return;
        }
        
        renderProductDetails(product);
        setupProductEventListeners(product);
        
    } catch (error) {
        console.error('Product detail error:', error);
        window.location.href = 'products.html';
    }
}

async function fetchProductDetails(productId) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        if (!response.ok) throw new Error('Product not found');
        const product = await response.json();
        
        // Add frontend-specific properties
        return {
            ...product,
            originalPrice: calculateOriginalPrice(product.price),
            rating: 4.5,
            reviews: Math.floor(Math.random() * 50) + 10,
            benefits: [
                'High yield',
                'Disease resistant',
                'Premium quality'
            ],
            cropType: getCropType(product.name)
        };
    } catch (error) {
        console.error('Failed to fetch product:', error);
        return products.find(p => p._id === productId) || null;
    }
}

function renderProductDetails(product) {
    document.querySelector('.main-image img').src = `images/products/${product.image}`;
    document.querySelector('.main-image img').alt = product.name;
    document.querySelector('h1').textContent = product.name;
    document.querySelector('.rating').innerHTML = `
        ${generateStarRating(product.rating)} 
        <span>${product.rating.toFixed(1)} (${product.reviews} reviews)</span>
    `;
    document.querySelector('.current-price').textContent = `$${product.price.toFixed(2)}`;
    
    if (product.originalPrice) {
        document.querySelector('.original-price').textContent = `$${product.originalPrice.toFixed(2)}`;
        const discount = Math.round((1 - product.price / product.originalPrice) * 100);
        document.querySelector('.discount').textContent = `${discount}% off`;
    } else {
        document.querySelector('.original-price').style.display = 'none';
        document.querySelector('.discount').style.display = 'none';
    }
    
    document.querySelector('.availability').innerHTML = `
        <i class="fas fa-${product.stock > 0 ? 'check' : 'times'}-circle"></i>
        ${product.stock > 0 ? `In stock (${product.stock} available)` : 'Out of stock'}
    `;
    
    document.querySelector('#description').innerHTML = `
        <h3>Product Description</h3>
        <p>${product.description}</p>
        ${product.benefits ? `
            <p>Key benefits:</p>
            <ul>
                ${product.benefits.map(benefit => `<li>${benefit}</li>`).join('')}
            </ul>
        ` : ''}
    `;
    
    // Load related products
    const relatedProducts = products.filter(p => 
        p.category === product.category && p._id !== product._id
    ).slice(0, 4);
    
    const relatedGrid = document.querySelector('#related-products');
    if (relatedProducts.length > 0) {
        relatedProducts.forEach(p => {
            relatedGrid.appendChild(createProductCard(p));
        });
    } else {
        relatedGrid.innerHTML = '<p>No related products found.</p>';
    }
}

function setupProductEventListeners(product) {
    // Quantity controls
    document.querySelector('.minus').addEventListener('click', function() {
        const input = document.querySelector('#quantity');
        let value = parseInt(input.value);
        if (value > 1) {
            input.value = value - 1;
        }
    });
    
    document.querySelector('.plus').addEventListener('click', function() {
        const input = document.querySelector('#quantity');
        let value = parseInt(input.value);
        if (value < product.stock) {
            input.value = value + 1;
        } else {
            showToast(`Only ${product.stock} available in stock`, 'warning');
        }
    });
    
    // Size options
    document.querySelectorAll('.size-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelector('.size-option.active').classList.remove('active');
            this.classList.add('active');
        });
    });
    
    // Add to cart button
    document.querySelector('.add-to-cart').addEventListener('click', function() {
        if (product.stock <= 0) {
            showToast('This product is out of stock', 'warning');
            return;
        }
        
        const quantity = parseInt(document.querySelector('#quantity').value);
        const size = document.querySelector('.size-option.active')?.textContent || 'default';
        
        for (let i = 0; i < quantity; i++) {
            addToCart(product._id);
        }
        
        showToast(`${quantity} ${product.name} added to cart`, 'success');
    });
    
    // Buy now button
    document.querySelector('.buy-now').addEventListener('click', function() {
        if (product.stock <= 0) {
            showToast('This product is out of stock', 'warning');
            return;
        }
        
        const quantity = parseInt(document.querySelector('#quantity').value);
        cart = [{
            id: product._id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: quantity
        }];
        
        updateCart();
        window.location.href = 'checkout.html';
    });
    
    // Wishlist button
    document.querySelector('.wishlist').addEventListener('click', function() {
        this.innerHTML = '<i class="fas fa-heart"></i> In Wishlist';
        this.style.backgroundColor = '#f8f9fa';
        this.style.color = 'var(--primary-color)';
        showToast(`${product.name} added to wishlist`, 'info');
    });
}

// ======================
// UTILITY FUNCTIONS
// ======================

function generateStarRating(rating) {
    let stars = '';
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 1; i <= 5; i++) {
        if (i <= fullStars) {
            stars += '<i class="fas fa-star"></i>';
        } else if (i === fullStars + 1 && hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    
    return stars;
}

function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    if (tabBtns.length === 0) return;
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            document.querySelector('.tab-btn.active').classList.remove('active');
            this.classList.add('active');
            
            document.querySelector('.tab-pane.active').classList.remove('active');
            document.getElementById(tabId).classList.add('active');
        });
    });
}

function setupFAQ() {
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    if (faqQuestions.length === 0) return;
    
    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            const answer = this.nextElementSibling;
            const isActive = answer.classList.contains('active');
            
            document.querySelectorAll('.faq-answer').forEach(ans => {
                ans.classList.remove('active');
            });
            
            if (!isActive) {
                answer.classList.add('active');
            }
        });
    });
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check' : 
                          type === 'error' ? 'times' : 
                          type === 'warning' ? 'exclamation' : 'info'}-circle"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// Error handling for images
document.addEventListener('error', function(e) {
    if (e.target.tagName === 'IMG') {
        e.target.src = 'images/product-placeholder.jpg';
    }
}, true);