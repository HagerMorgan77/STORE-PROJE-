// =========================
// ELEMENTS
// =========================
const container = document.getElementById("products");
const money = n => '$' + Number(n).toFixed(2);
let products = [];
let availableCategories = [];

// =========================
// ⭐ Generate Star Rating
// =========================
function generateStarRating(rate) {
  let stars = "";
  const fullStars = Math.floor(rate);
  const halfStar = rate % 1 !== 0; 
  for (let i = 0; i < fullStars; i++) {
    stars += '<i class="fas fa-star"></i>';
  }
  if (halfStar) {
    stars += '<i class="fas fa-star-half-alt"></i>';
  }
  return stars;
}

// =========================
// API & FETCH PRODUCTS
// =========================
async function loadProducts() {
  try {
    container.innerHTML = `
    <div class="loading">
      <div class="loading-spinner"></div>
      <p style="text-align:center; color: var(--text-muted);">Loading products from API...</p>
    </div>`;  

    const res = await fetch("https://dummyjson.com/products?limit=2000");
    const data = await res.json();
    products = data.products;
    availableCategories = [...new Set(products.map(p => p.category))];

    buildMobileCategories();  
    updateFilterOptions();

    // =========================
    // RESTORE SEARCH VALUE
    // =========================
    const savedSearch = localStorage.getItem("searchValue");
    if (savedSearch) {
      searchInput.value = savedSearch;
      runSearch();
    } else {
      displayProducts(products);
    }

    // =========================
    // SORT PRODUCTS BY SAVED SORT
    // =========================
    const savedSort = localStorage.getItem("selectedSort");
    if (savedSort) {
      let sorted = [...products];
      if (savedSort === "price-low") sorted.sort((a, b) => a.price - b.price);
      if (savedSort === "price-high") sorted.sort((a, b) => b.price - a.price);
      if (savedSort === "rating") sorted.sort((a, b) => b.rating - a.rating);

      displayProducts(sorted);

      document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.remove("active");
        if (btn.dataset.sort === savedSort) btn.classList.add("active");
      });
    }
    if (!savedSort) {
      displayProducts(products);  
    }

    // =========================
    // RESTORE CATEGORY FROM localStorage
    // =========================
    const savedCategory = localStorage.getItem("selectedCategory");
    function restoreCategory() {
      if (savedCategory && availableCategories.includes(savedCategory)) {
        currentCategory = savedCategory;
        document.querySelectorAll('[data-category]').forEach(btn => {
          btn.classList.remove('active');
          if (btn.dataset.category === savedCategory) {
            btn.classList.add('active');
          }
        });
        const filteredProducts = products.filter(p => p.category === savedCategory);
        displayProducts(filteredProducts);
      }
    }
    restoreCategory();

    renderSwiper();
  } catch (err) {
    console.error('Error fetching products:', err);
    

    Swal.fire({
      icon: 'error',
      title: '<span style="color:#000000;">Failed to load products</span>', // العنوان باللون الأسود
      html: `<p style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'};">${err.message}</p>`,
      showCancelButton: true,
      confirmButtonText: 'Retry',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#0f4c75',
      cancelButtonColor: '#d32f2f',
      background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
      color: document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a',
    }).then((result) => {
      if (result.isConfirmed) {
        loadProducts(); // إعادة المحاولة
      }
    });
    container.innerHTML = `
  <div class="error-box" style="
      padding:20px;
      text-align:center;
      background:#ffe3e3;
      color:#b00020;
      border-radius:12px;
      font-size:18px;
      font-weight:600;
      margin-top:20px;
  ">
    Failed to load products.<br>
    <span style="font-size:14px; color:#444;">Please try again.</span>
  </div>
`;
  }
}
loadProducts();

// =========================
// DISPLAY PRODUCTS
// =========================
function displayProducts(list) {
  container.innerHTML = "";

  if (list.length === 0) {
    container.innerHTML = "<p>No products found.</p>";
    return;
  }

  list.forEach(p => {
    const discount = Math.round(p.discountPercentage) || 0; 
    const hasDiscount = discount > 0;  
    const finalPrice = hasDiscount ? p.price * (1 - discount / 100) : p.price;

    const productCard = document.createElement("div");
    productCard.className = "card";

    productCard.innerHTML = `
      ${hasDiscount ? `<div class="card-badge">${discount}% OFF</div>` : ''}
      <div class="media">
        <img src="${p.thumbnail}" alt="${p.title}" loading="lazy">
      </div>
      <div class="top-row">
        <div style="text-align: left">
          <div class="title">${p.title}</div>
          <div class="brand">${p.category}</div>
          <div class="rating">
            ${generateStarRating(p.rating)}
            <span style="color: var(--text-muted); margin-left: 8px;">(${p.stock || 0} in stock)</span>
          </div>
        </div>
        <div class="price">
          ${money(finalPrice)}
          ${hasDiscount ? `<div class="old-price">${money(p.price)}</div>` : ''}
        </div>
      </div>
      <div class="desc">${p.description || 'No description available'}</div>
      <div class="actions">
        <button class="btn btn-primary add-to-cart" data-action="add" data-id="${p.id}">
          <i class="fas fa-cart-plus"></i>
          <span>Add to Cart</span>
        </button>
        <button class="btn btn-outline" data-action="view" data-id="${p.id}">
          <i class="fas fa-eye"></i>
          <span>View</span>
        </button>
        <button class="btn-icon" data-action="favorite" data-id="${p.id}" title="Add to Wishlist">
          <i class="far fa-heart"></i>
        </button>
      </div>`;

    container.appendChild(productCard);

    // =========================
    // ADD TO CART EVENT
    // =========================
    const addButton = productCard.querySelector(".add-to-cart");
    addButton.addEventListener("click", () => addToCart(p.id));
  });
}

// =========================
// SWIPER SLIDER
// =========================
function renderSwiper() {
  const wrapper = document.getElementById('swiper-wrapper');
  wrapper.innerHTML = ''; 

  products.slice(0, 10).forEach(product => {
    const slide = document.createElement('div');
    slide.className = 'swiper-slide';
    slide.innerHTML = `
      <img src="${product.thumbnail}" alt="${product.title}">
      <h3>${product.title}</h3>
      <span>$${product.price}</span>`;
    wrapper.appendChild(slide);
  });

  new Swiper('.mySwiper', {
    slidesPerView: 1,
    spaceBetween: 10,
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev',
    },
    pagination: {
      el: '.swiper-pagination',
      clickable: true,
    },
    autoplay: {
      delay: 2000,
      disableOnInteraction: false,
    },
    breakpoints: {
      640: { slidesPerView: 2 },
      768: { slidesPerView: 3 },
    }
  });
}

// =========================
// DARK MODE
// =========================
const themeBtn = document.getElementById('themeBtn'); 
themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
});
if(localStorage.getItem('theme') === 'dark'){
  document.body.classList.add('dark');
}

// =========================
// GLOBAL ELEMENTS
// =========================
const searchInput = document.getElementById("search");
const searchBtn = document.getElementById("searchBtn");
const filterBtns = document.querySelectorAll(".filter-btn");
const topCount = document.getElementById("topCount");
let cartCount = 0;

// =========================
// SEARCH FILTER
// =========================
function runSearch() {
  let filterSearch = products;
  if (currentCategory !== "") {
    filterSearch = filterSearch.filter(p => p.category === currentCategory);
  }
  const value = searchInput.value.toLowerCase().trim();
  localStorage.setItem("searchValue", value);
  const result = filterSearch.filter(product => product.title.toLowerCase().includes(value));
  displayProducts(result);
}
searchBtn.addEventListener("click", runSearch);
searchInput.addEventListener("keydown", e => { if (e.key === "Enter") runSearch(); });
searchInput.addEventListener("input", runSearch);

// =========================
// SORT FILTER
// =========================
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelector(".filter-btn.active").classList.remove("active");
    btn.classList.add("active");
    const sortType = btn.dataset.sort;
    localStorage.setItem("selectedSort", sortType);
    let sorted = [...products];
    if (sortType === "price-low") sorted.sort((a, b) => a.price - b.price);
    if (sortType === "price-high") sorted.sort((a, b) => b.price - a.price);
    if (sortType === "rating") sorted.sort((a, b) => b.rating - a.rating);
    displayProducts(sorted);
  });
});

// =========================
// BRAND FILTER (NAVBAR)
// =========================
const navFilter = document.querySelector(".nav-filter");
const allFilter = document.getElementById("allFilter");
let currentCategory = "";

function updateFilterOptions() {
  navFilter.innerHTML = "";
  availableCategories.forEach(category => {
    const formatted = category.replace(/-/g, " ").toUpperCase();
    const btn = document.createElement("button");
    btn.className = "filter-option";
    btn.dataset.category = category;
    btn.textContent = formatted;
    navFilter.appendChild(btn);
  });
  addFilterEventListeners();
}

function addFilterEventListeners() {
  const desktopOptions = document.querySelectorAll(".filter-option");
  desktopOptions.forEach(option => {
    option.addEventListener("click", () => {
      currentCategory = option.dataset.category;
      desktopOptions.forEach(o => o.classList.remove("active"));
      option.classList.add("active");
      saveCurrentCategory();
      runSearch();
    });
  });
}

allFilter.addEventListener("click", () => {
  currentCategory = "";
  saveCurrentCategory();
  document.querySelectorAll(".filter-option").forEach(b => b.classList.remove("active"));
  runSearch();
});

// =========================
// MOBILE MENU & CATEGORIES
// =========================
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const mobileMenu = document.getElementById("mobileMenu");
const mobileCategoriesBox = document.getElementById("mobileCategories");

mobileMenuBtn.addEventListener("click", () => {
  mobileMenu.classList.toggle("active");
});

function buildMobileCategories() {
  mobileCategoriesBox.innerHTML = ""; 
  const allBtnMobile = document.createElement("button");
  allBtnMobile.className = "cat-option active";
  allBtnMobile.dataset.category = "";
  allBtnMobile.textContent = "ALL PRODUCTS";
  mobileCategoriesBox.appendChild(allBtnMobile);

  availableCategories.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "cat-option";
    btn.dataset.category = cat;
    btn.textContent = cat.replace(/-/g, " ").toUpperCase();
    mobileCategoriesBox.appendChild(btn);
  });

  addMobileEvents();
}

function addMobileEvents() {
  const catBtns = document.querySelectorAll(".cat-option");
  catBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      catBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentCategory = btn.dataset.category;
      saveCurrentCategory();
      runSearch();
      mobileMenu.classList.remove("active");
    });
  });
}

function saveCurrentCategory() {
  localStorage.setItem("selectedCategory", currentCategory);
}

// =========================
// CART SHOPPING CODE
// =========================
let cart = JSON.parse(localStorage.getItem('cart')) || [];
const addToCart = (id) => {
  const product = products.find(p => p.id === id);
  if (!product) return;

  const existingItem = cart.find(item => item.id === id);
  if (existingItem) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      icon: 'info',
      html: `<span style="color:${document.body.classList.contains('dark') ? '#ff6b6b' : '#d32f2f'}; font-weight:bold;">The product already exists!</span><br>
            <span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'};">
              You have already added <strong>${product.title}</strong> to your cart.
            </span>`,
      background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
      iconColor: document.body.classList.contains('dark') ? '#ff6b6b' : '#d32f2f',
      showClass: { popup: 'animate__animated animate__fadeInRight' },
      hideClass: { popup: 'animate__animated animate__fadeOutRight' }
    });
    
    return;
  }

  cart.push({ ...product, quantity: 1 });
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  Swal.fire({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    icon: 'success',
    html: `<span style="color:${document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75'}; font-weight:bold;">Product Added!</span><br>
          <span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0f4c75'};">
              You have added <strong>${product.title}</strong> to your cart.
          </span>`,
    background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
    iconColor: document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75',
    showClass: { popup: 'animate__animated animate__fadeInRight' },
    hideClass: { popup: 'animate__animated animate__fadeOutRight' }
  });
  
};

// =========================
// UPDATE CART DISPLAY
// =========================
const updateCartCount = () => {
  let countElement = document.getElementById('topCount');
  countElement.textContent = cart.length;
};
updateCartCount();

const cartBody = document.getElementById('cartBody');
const cartTotal = document.getElementById('cartTotal');
const cartToggleCount = document.getElementById('cartCount');

// =========================
// DISPLAY CART ITEMS
// =========================
function updateCartDisplay() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartToggleCount.textContent = totalItems;

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  cartTotal.textContent = money(total);

  if (cart.length === 0) {
    cartBody.innerHTML = `
      <div class="empty-cart">
        <i class="fas fa-shopping-cart" style="font-size: 40px; margin-bottom: 10px;"></i>
        <p>Your cart is empty</p>
        <p>Add some products to get started</p>
      </div>`;
    return;
  }

  cartBody.innerHTML = '';
  cart.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <img src="${item.thumbnail}" alt="${item.title}" style="width: 60px; height: 60px; object-fit: cover;">
      <div class="info">
        <div style="font-weight: 700">${item.title}</div>
        <div class="muted">${money(item.price)}</div>
        <div class="qty-controls">
          <button class="qty-btn" data-action="dec" data-id="${item.id}">-</button>
          <div style="min-width: 30px; text-align: center; font-weight: 600">${item.quantity}</div>
          <button class="qty-btn" data-action="inc" data-id="${item.id}">+</button>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px; align-items: center;">
        <div style="font-weight: 800; font-size: 16px;">${money(item.price * item.quantity)}</div>
        <button class="icon-btn" data-action="remove" data-id="${item.id}" title="Remove" style="width: 36px; height: 36px;">
          <i class="fas fa-trash"></i>
        </button>
      </div>`;
    cartBody.appendChild(row);
  });

  // =========================
  // QUANTITY BUTTONS
  // =========================
  document.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const action = btn.dataset.action;
      const item = cart.find(i => i.id === id);
      if (!item) return;
      if (action === 'inc') item.quantity++;
      if (action === 'dec') item.quantity > 1 ? item.quantity-- : cart = cart.filter(i => i.id != id);
      localStorage.setItem('cart', JSON.stringify(cart));
      updateCartDisplay();
      updateCartCount();
    });
  });

  // =========================
  // REMOVE BUTTONS
  // =========================
  document.querySelectorAll('.icon-btn[data-action="remove"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const item = cart.find(i => i.id === id);
      if (!item) return;
      Swal.fire({
        title: `<span style="color:${document.body.classList.contains('dark') ? '#fff' : '#0f4c75'};">Remove Item?</span>`,
        html: `<span style="color:${document.body.classList.contains('dark') ? '#ffffff' : '#0d1b2a'};">
                Are you sure you want to remove <strong>${item.title}</strong> from your cart?
              </span>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, remove it!',
        cancelButtonText: 'Cancel',
        background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
        color: document.body.classList.contains('dark') ? '#ffffff' : '#0d1b2a',
        confirmButtonColor: '#3282b8',
        cancelButtonColor: '#d32f2f',
        iconColor: '#0f4c75',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' }
      }).then((result) => {
        if (result.isConfirmed) {
          // إزالة العنصر من السلة
          cart = cart.filter(i => i.id !== id);
          localStorage.setItem('cart', JSON.stringify(cart));
          updateCartDisplay();
          updateCartCount();
            Swal.fire({
            title: `<span style="color:${document.body.classList.contains('dark') ? '#fff' : '#000'};">Removed!</span>`,
            html: `<span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'};">
                    ${item.title} has been removed from your cart.
                  </span>`,
            icon: 'success',
            confirmButtonText: 'OK',
            confirmButtonColor: document.body.classList.contains('dark') ? '#444' : '#0f4c75',
            background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
            color: document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a',
            iconColor: '#0f4c75'
          });
        }
      });
    });
  });
}  

// =========================
// CART TOGGLE
// =========================
const cartSheet = document.getElementById('cartSheet');
document.getElementById('openCart').addEventListener('click', () => {
  cartSheet.classList.toggle('open');
  updateCartDisplay();
});
document.getElementById('closeCart').addEventListener('click', () => {
  cartSheet.classList.remove('open');
});

// =========================
// CHECKOUT BUTTON
// =========================
document.getElementById('checkoutBtn').addEventListener('click', function() {
  if (cart.length === 0) {
    Swal.fire({
      icon: 'warning',
      title: `<span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#000000'};">Empty Cart</span>`,
      html: `<span style="color:${document.body.classList.contains('dark') ? '#ff6b6b' : '#d32f2f'}; font-weight:bold;">Your cart is empty!</span><br>
            <span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'};">Add some products first.</span>`,
      confirmButtonColor: '#0f4c75',
      background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
      iconColor: '#0f4c75'
    });
    
    return;
  }

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  Swal.fire({
    title: `<span style="color:${document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75'};">Checkout</span>`,
    html: `<span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#000000'};">Are you sure you want to checkout?</span><br><br>
          <strong style="color:${document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75'};">Total: ${money(total)}</strong><br>
          <small style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'};">Items: ${cart.reduce((sum, item) => sum + item.quantity, 0)}</small>`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#3282b8', // زر Confirm باللون الجديد
    cancelButtonColor: document.body.classList.contains('dark') ? '#d32f2f' : '#d32f2f',
    confirmButtonText: 'Yes, proceed!',
    cancelButtonText: 'Cancel',
    background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
    color: document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a',
    iconColor: document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75',
    showClass: { popup: 'animate__animated animate__fadeInDown' },
    hideClass: { popup: 'animate__animated animate__fadeOutUp' }
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({
        title: `<span style="color:${document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75'};">Order Placed!</span>`,
        html: `<span style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0f4c75'}; font-weight:bold;">
                Thank you for your purchase!
              </span>`,
        icon: 'success',
        background: document.body.classList.contains('dark') ? '#2a2a2a' : '#f2f2f2',
        color: document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a',
        iconColor: document.body.classList.contains('dark') ? '#32e0c4' : '#0f4c75',
        confirmButtonText: 'OK',
        confirmButtonColor: '#3282b8',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        customClass: { popup: document.body.classList.contains('dark') ? 'swal-dark-border' : '' }
      });
  
      // تنظيف السلة بعد تأكيد الطلب
      cart = [];
      localStorage.removeItem('cart');
      updateCartDisplay();
      updateCartCount();
      cartSheet.classList.remove('open');
    }
  });
  
  
});

// =========================
// CLEAR CART BUTTON
// =========================
document.getElementById('clearCart').addEventListener('click', () => {
  cart = [];
  localStorage.removeItem('cart');
  updateCartDisplay();
  updateCartCount();
});
updateCartDisplay();


// =========================
// VIEW BUTTON ALERT
// =========================
container.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action="view"]');
  if (!btn) return;

  const productId = btn.dataset.id;
  const product = products.find(p => p.id == productId);
  if (!product) return;

  Swal.fire({
    title: `<strong style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0f4c75'};">${product.title}</strong>`,
    html: `
      <div style="text-align:center;">
        <img src="${product.thumbnail}" alt="${product.title}" 
            style="width:100%; max-width:300px; border-radius:10px; margin-bottom:15px; box-shadow:0 4px 12px rgba(0,0,0,0.2);">
      </div>
      <p style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'}; line-height:1.5; margin-bottom:10px;">
        ${product.description}
      </p>
      <p style="color:${document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a'}; margin-bottom:5px;">
        <strong>Price:</strong> <span style="color:#d32f2f; font-weight: bold;">${money(product.price)}</span>
      </p>
    `,
    showCloseButton: true,
    focusConfirm: false,
    confirmButtonText: 'Close',
    background: document.body.classList.contains('dark') ? '#2d2d2d' : '#f2f2f2', // لون أفتح شوية في الداكن
    color: document.body.classList.contains('dark') ? '#f2f2f2' : '#0d1b2a',
    iconColor: '#0f4c75',
    showClass: { popup: 'animate__animated animate__fadeInDown' },
    hideClass: { popup: 'animate__animated animate__fadeOutUp' }
  });
  
  
});
// =========================
// FAVORITE BUTTON TOGGLE (Heart Color)
// =========================
container.addEventListener('click', (e) => {
  const favBtn = e.target.closest('button[data-action="favorite"]');
  if (!favBtn) return;

  // Toggle favorite
  favBtn.classList.toggle('favorited');

  const icon = favBtn.querySelector('i');
  if (favBtn.classList.contains('favorited')) {
    icon.style.color = '#d32f2f';
    icon.style.fontW = '14px'; // تكبير الأيقونة

  } else {
    icon.style.color = ''; 
  }
});















