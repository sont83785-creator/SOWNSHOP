let categories = ["Giày", "Đồng hồ", "Túi xách", "Phụ kiện"];
const uniqueProductNames = {
  "Giày": [
    "Giày Nike Air Max", "Giày Adidas Ultraboost", "Giày Puma RS-X", "Giày Converse Chuck Taylor",
    "Giày Vans Old Skool", "Giày New Balance 574", "Giày Reebok Club C", "Giày Asics Gel-Kayano",
    "Giày Nike Dunk Low", "Giày Adidas Stan Smith", "Giày Puma Slipstream", "Giày Converse Run Star",
    "Giày Vans Sk8-Hi", "Giày New Balance 990", "Giày Reebok Classic Leather", "Giày Asics GT-2160",
    "Giày Nike Zoom Pegasus", "Giày Adidas Yeezy Knit", "Giày Puma Court Rider", "Giày Converse One Star",
    "Giày Vans Authentic", "Giày New Balance 327", "Giày Reebok Nano X", "Giày Asics Novablast",
    "Giày SOWNSHOP Runner"
  ],
  "Đồng hồ": [
    "Đồng hồ Chrono S", "Đồng hồ Minimal", "Đồng hồ Casio Vintage", "Đồng hồ Seiko 5 Sports",
    "Đồng hồ Citizen Eco-Drive", "Đồng hồ Tissot Classic", "Đồng hồ Fossil Grant", "Đồng hồ Daniel Wellington",
    "Đồng hồ Casio G-Shock", "Đồng hồ Seiko Presage", "Đồng hồ Citizen ProMaster", "Đồng hồ Tissot Heritage",
    "Đồng hồ Fossil Machine", "Đồng hồ Daniel Wellington Petite", "Đồng hồ Orient Bambino", "Đồng hồ Timex Weekender",
    "Đồng hồ Garmin Vivoactive", "Đồng hồ Apple Watch Series", "Đồng hồ Samsung Galaxy Watch", "Đồng hồ Huawei Watch GT",
    "Đồng hồ Skagen Holst", "Đồng hồ Braun Classic", "Đồng hồ MVMT Chronograph", "Đồng hồ Lorus Sport",
    "Đồng hồ SOWNSHOP Edition"
  ],
  "Túi xách": [
    "Túi xách Studio", "Balo Everyday", "Balo Travel Max", "Túi Tote Elegant",
    "Túi đeo chéo Metro", "Ví da Compact", "Ba lô công sở", "Túi xách Miu Classic",
    "Balo Laptop Shield", "Túi du lịch Weekender", "Túi clutch Evening", "Ví dài Executive",
    "Balo North Peak", "Túi tote Canvas", "Túi mini Urban", "Ba lô chống nước",
    "Túi xách da Vega", "Balo trẻ em Comfy", "Túi đeo vai Luna", "Ví card gọn nhẹ",
    "Balo gaming Titan", "Túi giữ nhiệt Picnic", "Túi Gym Active", "Balo camera Pro",
    "Túi SOWNSHOP Signature"
  ],
  "Phụ kiện": [
    "Kính râm Classic", "Tai nghe Wireless", "Tai nghe Studio", "Loa Mini",
    "Đồng hồ thông minh", "Kính mát Aviator", "Tai nghe chống ồn", "Kính mắt Square",
    "Nón thời trang", "Găng tay thể thao", "Dây da đồng hồ", "Thắt lưng da",
    "Ví đứng Executive", "Kẹp tóc Pearl", "Khăn lụa Serenity", "Tất thể thao",
    "Mũ lưỡi trai Urban", "Vòng tay Leather", "Pin sạc dự phòng", "Giá đỡ điện thoại",
    "Ốp lưng Shield", "Mắt kính Blue Light", "Kẹp cà vạt Classic", "Cài áo Minimal",
    "Phụ kiện SOWNSHOP Gold"
  ]
};
const categoryImages = {
  "Giày": ["1542291026-7eec264c27ff", "1549298916-b41d501d3772", "1460353581641-37baddab0fa2"],
  "Đồng hồ": ["1523275335684-37898b6baf30", "1524805444758-089113d48a6d", "1524592094714-0f0654e20314"],
  "Túi xách": ["1553062407-98eeb64c6a62", "1581605405669-fcdf81165afa", "1559563458-527698bf5295"],
  "Phụ kiện": ["1505740420928-5e560c06d30e", "1511499767150-a48a237f0083", "1572635196237-14b3f281503f"]
};

const defaultProducts = [];
let productId = 1;
categories.forEach(category => {
  uniqueProductNames[category].forEach((name, index) => {
    const imageId = categoryImages[category][index % categoryImages[category].length];
    defaultProducts.push({
      id: productId,
      name,
      category,
      price: 390000 + ((productId * 137000) % 3200000),
      stock: 3 + ((productId * 7) % 48),
      image: `https://images.unsplash.com/photo-${imageId}?auto=format&fit=crop&w=700&q=85`,
      description: `Sản phẩm ${category.toLowerCase()} chính hãng, thiết kế hiện đại và chất lượng cao của SOWNSHOP.`
    });
    productId++;
  });
});

let products = [];
let users = [];
let currentUser = null;
let cart = [];
let wishlist = [];
let currentCategory = "Tất cả";

const $ = id => document.getElementById(id);

function formatPrice(value) { return new Intl.NumberFormat("vi-VN").format(value) + " ₫"; }

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

async function persistCart() {
  if (!currentUser) return;
  const response = await fetch("/api/me/cart", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cart.map(item => ({ productId: item.id, quantity: item.quantity })))
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Không thể lưu giỏ hàng");
  }
}

async function persistWishlist() {
  if (!currentUser) return;
  const response = await fetch("/api/me/wishlist", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(wishlist)
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Không thể lưu yêu thích");
  }
}

async function loadAccountData() {
  if (!currentUser) {
    cart = [];
    wishlist = [];
    users = [];
    return;
  }
  const [cartResponse, wishlistResponse] = await Promise.all([
    fetch("/api/me/cart"),
    fetch("/api/me/wishlist")
  ]);
  if (!cartResponse.ok || !wishlistResponse.ok) throw new Error("Không thể tải dữ liệu tài khoản");
  const [cartItems, wishlistIds] = await Promise.all([cartResponse.json(), wishlistResponse.json()]);
  cart = cartItems.map(item => ({
    id: item.id,
    name: item.name,
    price: item.price,
    image: item.image,
    quantity: item.quantity
  }));
  wishlist = wishlistIds;
  if (["admin", "staff"].includes(currentUser.role)) {
    const usersResponse = await fetch("/api/users");
    if (!usersResponse.ok) throw new Error("Không thể tải danh sách người dùng");
    users = await usersResponse.json();
  }
}

let heroIndex = 0;
let heroTimer = null;

function showHeroSlide(index) {
  const slides = [...document.querySelectorAll(".hero-slide")];
  const dots = [...document.querySelectorAll("[data-slide-dot]")];
  if (!slides.length) return;
  heroIndex = (index + slides.length) % slides.length;
  slides.forEach((slide, slideIndex) => slide.classList.toggle("active", slideIndex === heroIndex));
  dots.forEach((dot, dotIndex) => dot.classList.toggle("active", dotIndex === heroIndex));
  clearInterval(heroTimer);
  heroTimer = setInterval(() => showHeroSlide(heroIndex + 1), 5000);
}

function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $("toast").classList.remove("show"), 2200);
}

function requireLogin() {
  if (currentUser) return true;
  openAuth();
  showToast("Vui lòng đăng nhập để tiếp tục");
  return false;
}

function switchView(view, productId = null) {
  if (view === "wishlist" && !currentUser) {
    openAuth("login");
    showToast("Vui lòng đăng nhập để xem yêu thích");
    view = "home";
  }
  if (view === "admin" && (!currentUser || !["admin", "staff"].includes(currentUser.role))) {
    view = "home";
    showToast("Trang quản trị dành cho quản trị viên");
  }
  document.querySelectorAll(".view").forEach(section => section.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.view === view));
  document.body.classList.toggle("body-admin", view === "admin");
  const target = view === "detail" ? "detailView" : view + "View";
  if ($(target)) $(target).classList.add("active");
  if (view === "detail") renderDetail(productId);
  if (view === "wishlist") renderWishlist();
  if (view === "admin") switchAdminPage(adminPage);
  window.scrollTo({ top: 0, behavior: "smooth" });
  history.replaceState(null, "", "#" + view + (productId ? "/" + productId : ""));
}

function renderProducts() {
  const search = $("searchInput").value.trim().toLowerCase();
  const filtered = products.filter(product =>
    (currentCategory === "Tất cả" || product.category === currentCategory) &&
    (!search || product.name.toLowerCase().includes(search) || product.category.toLowerCase().includes(search))
  );
  $("productGrid").innerHTML = filtered.map(product => `
    <article class="product-card">
      <div class="product-image-wrap">
        <img src="${product.image}" alt="${product.name}" loading="lazy" data-detail="${product.id}">
        <button class="wishlist ${wishlist.includes(product.id) ? "active" : ""}" data-wishlist="${product.id}" aria-label="Yêu thích">${wishlist.includes(product.id) ? "♥" : "♡"}</button>
      </div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <div class="product-name-row">
          <button class="product-name product-name-button" data-detail="${product.id}">${product.name}</button>
          <span class="product-price">${formatPrice(product.price)}</span>
        </div>
        <div class="product-bottom">
          <span class="stock">${product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Hết hàng"}</span>
          <button class="add-cart" data-add="${product.id}" ${product.stock === 0 ? "disabled" : ""} aria-label="Thêm ${product.name} vào giỏ">+</button>
        </div>
      </div>
    </article>
  `).join("");
  $("emptyState").hidden = filtered.length !== 0;
}

function renderDetail(id) {
  const product = products.find(item => item.id === Number(id));
  if (!product) { switchView("shop"); return; }
  $("detailContainer").innerHTML = `
    <button class="text-button" id="backToShop">← Quay lại cửa hàng</button>
    <div class="detail-layout">
      <img class="detail-image" src="${product.image}" alt="${product.name}">
      <div class="detail-copy">
        <span class="eyebrow">${product.category}</span>
        <h1>${product.name}</h1>
        <div class="detail-price">${formatPrice(product.price)}</div>
        <p class="detail-description">${product.description || "Sản phẩm chất lượng được lựa chọn kỹ lưỡng bởi SOWNSHOP."}</p>
        <div class="stock">${product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Tạm hết hàng"}</div>
        <div class="detail-actions">
          <button class="primary-button" data-detail-add="${product.id}" ${product.stock === 0 ? "disabled" : ""}>Thêm vào giỏ hàng</button>
          <button class="detail-wishlist ${wishlist.includes(product.id) ? "active" : ""}" data-detail-wishlist="${product.id}">${wishlist.includes(product.id) ? "♥" : "♡"}</button>
        </div>
      </div>
    </div>
  `;
}

function renderWishlist() {
  const saved = products.filter(product => wishlist.includes(product.id));
  $("wishlistEmpty").hidden = saved.length !== 0;
  $("wishlistGrid").innerHTML = saved.map(product => `
    <article class="product-card">
      <div class="product-image-wrap">
        <img src="${product.image}" alt="${product.name}" data-detail="${product.id}">
        <button class="wishlist active" data-wishlist="${product.id}" aria-label="Bỏ yêu thích">♥</button>
      </div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <div class="product-name-row"><button class="product-name product-name-button" data-detail="${product.id}">${product.name}</button><span class="product-price">${formatPrice(product.price)}</span></div>
        <div class="product-bottom"><span class="stock">Còn ${product.stock} sản phẩm</span><button class="add-cart" data-add="${product.id}" ${product.stock === 0 ? "disabled" : ""}>+</button></div>
      </div>
    </article>
  `).join("");
}

function renderBestSellers() {
  const featuredIds = [1, 2, 4, 7];
  const featured = featuredIds.map(id => products.find(product => product.id === id)).filter(Boolean);
  $("bestSellerGrid").innerHTML = featured.map(product => `
    <article class="product-card">
      <div class="product-image-wrap">
        <img src="${product.image}" alt="${product.name}" loading="lazy" data-detail="${product.id}">
        <span class="best-seller-tag">Bán chạy</span>
        <button class="wishlist ${wishlist.includes(product.id) ? "active" : ""}" data-wishlist="${product.id}" aria-label="Yêu thích">${wishlist.includes(product.id) ? "♥" : "♡"}</button>
      </div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <div class="product-name-row">
          <button class="product-name product-name-button" data-detail="${product.id}">${product.name}</button>
          <span class="product-price">${formatPrice(product.price)}</span>
        </div>
        <div class="product-bottom">
          <span class="stock">Đã bán hơn 100+</span>
          <button class="add-cart" data-add="${product.id}" ${product.stock === 0 ? "disabled" : ""} aria-label="Thêm ${product.name} vào giỏ">+</button>
        </div>
      </div>
    </article>
  `).join("");
}

async function toggleWishlist(id) {
  if (!requireLogin()) return;
  const previous = [...wishlist];
  if (wishlist.includes(id)) wishlist = wishlist.filter(item => item !== id);
  else wishlist.push(id);
  try {
    await persistWishlist();
  } catch (error) {
    wishlist = previous;
    showToast(error.message);
    return;
  }
  renderProducts();
  renderWishlist();
  if ($("detailContainer").innerHTML) renderDetail(id);
  showToast(wishlist.includes(id) ? "Đã thêm vào yêu thích" : "Đã bỏ khỏi yêu thích");
}

async function addToCart(id) {
  const product = products.find(item => item.id === id);
  if (!product || product.stock === 0) return;
  if (!requireLogin()) return;
  const existing = cart.find(item => item.id === id);
  const quantity = existing ? existing.quantity : 0;
  if (quantity >= product.stock) { showToast("Đã đạt số lượng tồn kho"); return; }
  const previous = cart.map(item => ({ ...item }));
  if (existing) existing.quantity += 1;
  else cart.push({ id, name: product.name, price: product.price, image: product.image, quantity: 1 });
  try {
    await persistCart();
  } catch (error) {
    cart = previous;
    showToast(error.message);
    return;
  }
  renderCart();
  showToast("Đã thêm vào giỏ hàng");
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  $("cartCount").textContent = count;
  $("drawerCount").textContent = `(${count})`;
  $("cartItems").innerHTML = cart.length ? cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}">
      <div><div class="cart-item-name">${item.name}</div><div class="cart-item-price">${formatPrice(item.price)}</div>
        <div class="quantity"><button data-decrease="${item.id}">−</button><span>${item.quantity}</span><button data-increase="${item.id}">+</button></div>
      </div><button class="remove-item" data-remove="${item.id}">×</button>
    </div>
  `).join("") : `<div class="cart-empty">Giỏ hàng đang trống</div>`;
  $("cartSubtotal").textContent = formatPrice(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));
  $("cartFooter").style.display = cart.length ? "block" : "none";
}

async function changeCartQuantity(id, delta) {
  const item = cart.find(entry => entry.id === id);
  if (!item) return;
  const previous = cart.map(entry => ({ ...entry }));
  item.quantity += delta;
  if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== id);
  try {
    await persistCart();
  } catch (error) {
    cart = previous;
    showToast(error.message);
    return;
  }
  renderCart();
}

function renderAdmin(search = "") {
  const term = search.trim().toLowerCase();
  const category = $("adminCategoryFilter")?.value || "Tất cả";
  let filteredFixed = products.filter(product =>
    (product.name.toLowerCase().includes(term) || product.category.toLowerCase().includes(term)) &&
    (category === "Tất cả" || product.category === category)
  );
  const sort = $("adminSortFilter")?.value || "newest";
  if (sort === "priceAsc") filteredFixed.sort((a, b) => a.price - b.price);
  if (sort === "priceDesc") filteredFixed.sort((a, b) => b.price - a.price);
  if ($("totalProducts")) $("totalProducts").textContent = products.length;
  if ($("totalCategories")) $("totalCategories").textContent = new Set(products.map(product => product.category)).size;
  if ($("inventoryValue")) $("inventoryValue").textContent = formatPrice(products.reduce((sum, product) => sum + product.price * product.stock, 0));
  if ($("adminProductCount")) $("adminProductCount").textContent = products.length;
  if ($("adminStockCount")) $("adminStockCount").textContent = products.reduce((sum, product) => sum + product.stock, 0);
  if ($("adminMenuCount")) $("adminMenuCount").textContent = products.length;
  if ($("adminResultCount")) $("adminResultCount").textContent = `${filteredFixed.length} sản phẩm`;
  if ($("adminTableBody")) $("adminTableBody").innerHTML = filteredFixed.slice(0, adminVisibleCount).map(product => {
    return `<article class="admin-book-card">
      <div class="admin-book-cover"><img src="${product.image}" alt="${product.name}"><span class="admin-book-tag">${product.category}</span></div>
      <div class="admin-book-info"><h3>${product.name}</h3><span class="admin-book-meta">${product.description ? "Sản phẩm đang bán" : "SOWNSHOP"}</span><div class="admin-book-bottom"><strong class="admin-book-price">${formatPrice(product.price)}</strong><span class="admin-book-stock">Còn ${product.stock} món</span></div></div>
      <div class="admin-book-actions"><button data-edit="${product.id}">Sửa sản phẩm</button><button class="delete" data-delete="${product.id}">Xóa sản phẩm</button></div>
    </article>`;
  }).join("") + (filteredFixed.length > adminVisibleCount
    ? `<button class="admin-load-more" id="adminLoadMore">Xem thêm sản phẩm (${filteredFixed.length - adminVisibleCount})</button>`
    : "");
  if ($("adminLoadMore")) $("adminLoadMore").addEventListener("click", () => {
    adminVisibleCount += 24;
    renderAdmin("");
  });
}

function openAuth(tab = "login") {
  $("authModal").classList.add("open");
  setAuthTab(tab);
}

function closeAuth() { $("authModal").classList.remove("open"); }

function setAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(button => button.classList.toggle("active", button.dataset.authTab === tab));
  $("loginForm").hidden = tab !== "login";
  $("registerForm").hidden = tab !== "register";
}

function openCart() {
  if (!requireLogin()) return;
  $("cartDrawer").classList.add("open");
  $("overlay").classList.add("open");
}

function closeCart() {
  $("cartDrawer").classList.remove("open");
  $("overlay").classList.remove("open");
}

function openModal(product = null) {
  $("productModal").classList.add("open");
  $("productModalTitle").textContent = product ? "Cập nhật sản phẩm" : "Thêm sản phẩm";
  $("productId").value = product?.id || "";
  $("productName").value = product?.name || "";
  updateProductCategoryOptions(product?.category || categories[0]);
  $("newCategoryName").value = "";
  $("newCategoryName").hidden = true;
  $("productPrice").value = product?.price || "";
  $("productStock").value = product?.stock ?? "";
  $("productImage").value = product?.image || "";
  $("productImageFile").value = "";
  if (product?.image) {
    $("productImagePreview").src = product.image;
    $("productImagePreview").hidden = false;
  } else {
    $("productImagePreview").removeAttribute("src");
    $("productImagePreview").hidden = true;
  }
  $("productDescription").value = product?.description || "";
}

function closeModal() {
  $("productModal").classList.remove("open");
  $("productForm").reset();
}

function updateProductCategoryOptions(selectedCategory) {
  $("productCategory").innerHTML =
    categories.map(category => `<option value="${category}"${category === selectedCategory ? " selected" : ""}>${category}</option>`).join("") +
    `<option value="__new_category__">+ Tạo danh mục mới</option>`;
  if (selectedCategory && !categories.includes(selectedCategory)) {
    categories.push(selectedCategory);
  }
  $("productCategory").value = categories.includes(selectedCategory) ? selectedCategory : categories[0];
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) { resolve(""); return; }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Không thể đọc file hình ảnh"));
    reader.readAsDataURL(file);
  });
}

async function saveProductToServer(product) {
  const isExisting = products.some(item => item.id === product.id);
  const response = await fetch(isExisting ? `/api/products/${product.id}` : "/api/products", {
    method: isExisting ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product)
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Không thể lưu sản phẩm lên SQL Server");
  }
  const savedProduct = await response.json();
  return {
    id: savedProduct.id,
    name: savedProduct.name,
    category: savedProduct.category,
    price: savedProduct.price,
    stock: savedProduct.stock,
    image: savedProduct.image,
    description: savedProduct.description
  };
}

function refreshCategoryControls(selectedCategory = "Tất cả") {
  if ($("categoryTabs")) {
    $("categoryTabs").innerHTML =
      [`<button class="category-tab${selectedCategory === "Tất cả" ? " active" : ""}" data-category="Tất cả">Tất cả</button>`]
        .concat(categories.map(category => `<button class="category-tab${selectedCategory === category ? " active" : ""}" data-category="${category}">${category}</button>`))
        .join("");
  }
  if ($("adminCategoryFilter")) {
    const current = $("adminCategoryFilter").value || "Tất cả";
    $("adminCategoryFilter").innerHTML =
      `<option value="Tất cả"${current === "Tất cả" ? " selected" : ""}>Tất cả thể loại</option>` +
      categories.map(category => `<option value="${category}"${current === category ? " selected" : ""}>${category}</option>`).join("");
  }
}

function updateAccountUI() {
  document.querySelectorAll(".admin-only").forEach(button => button.hidden = !currentUser || !["admin", "staff"].includes(currentUser.role));
  $("accountSignedOut").hidden = !!currentUser;
  $("accountSignedIn").hidden = !currentUser;
  if (currentUser) {
    $("accountName").textContent = currentUser.name;
    $("accountRole").textContent =
      currentUser.role === "admin" ? "Quản trị viên" :
      currentUser.role === "staff" ? "Nhân viên" : "Khách hàng";
    $("avatarButton").textContent = currentUser.name.split(" ").map(word => word[0]).join("").slice(0, 2).toUpperCase();
    $("accountAdminButton").hidden = !["admin", "staff"].includes(currentUser.role);
  } else {
    $("avatarButton").textContent = "TK";
  }
}

async function loadRevenueReport(content) {
  try {
    const response = await fetch("/api/admin/reports");
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Không thể tải báo cáo doanh thu");
    }

    const report = await response.json();
    if (adminPage !== "reports") return;
    const maxDailyRevenue = Math.max(1, ...report.dailyRevenue.map(item => item.revenue));
    const dailyBars = report.dailyRevenue.map(item => {
      const height = Math.max(4, item.revenue / maxDailyRevenue * 100);
      const label = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" })
        .format(new Date(item.date));
      return `<div class="admin-bar" style="height:${height}%"><span>${label}</span></div>`;
    }).join("");
    const recentOrders = report.recentOrders.length
      ? report.recentOrders.map(order => `<tr>
          <td>#${order.id}</td>
          <td><strong>${escapeHtml(order.customerName)}</strong><br><span class="admin-list-muted">${escapeHtml(order.customerEmail)}</span></td>
          <td>${new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(order.orderDate))}</td>
          <td>${order.itemCount}</td>
          <td><strong>${formatPrice(order.totalAmount)}</strong></td>
          <td><span class="admin-status${order.status === "Processing" ? " pending" : order.status === "Cancelled" ? " danger" : ""}">${order.status === "Processing" ? "Đang xử lý" : order.status === "Completed" ? "Đã giao" : "Đã hủy"}</span></td>
        </tr>`).join("")
      : `<tr><td colspan="6" class="admin-empty">Chưa có đơn hàng nào được ghi nhận.</td></tr>`;

    content.innerHTML = `<div class="admin-simple-page">
      <div class="admin-simple-header"><div><span class="admin-breadcrumb">THỐNG KÊ CỬA HÀNG</span><h1>Báo cáo doanh thu</h1><p>Chỉ tính đơn hoàn tất. Thanh toán hiện đang mô phỏng, chưa kết nối ngân hàng.</p></div></div>
      <div class="admin-kpi-grid">
        <article class="admin-kpi"><span>Tổng doanh thu</span><strong>${formatPrice(report.totalRevenue)}</strong></article>
        <article class="admin-kpi"><span>Doanh thu hôm nay</span><strong>${formatPrice(report.todayRevenue)}</strong></article>
        <article class="admin-kpi"><span>Đơn hoàn tất</span><strong>${report.completedOrderCount}</strong></article>
        <article class="admin-kpi"><span>Giá trị trung bình/đơn</span><strong>${formatPrice(report.averageOrderValue)}</strong></article>
      </div>
      <div class="admin-detail-layout">
        <div class="admin-panel-card"><h3>Doanh thu 7 ngày gần nhất</h3>
          ${dailyBars ? `<div class="admin-bar-chart">${dailyBars}</div>` : `<div class="admin-empty">Chưa có doanh thu trong 7 ngày gần nhất.</div>`}
        </div>
        <div class="admin-panel-card"><h3>Tình hình cửa hàng</h3>
          <p class="admin-list-muted">Sản phẩm đang quản lý: <strong>${products.length}</strong></p>
          <p class="admin-list-muted">Giá trị hàng tồn kho: <strong>${formatPrice(products.reduce((sum, item) => sum + item.price * item.stock, 0))}</strong></p>
          <p class="admin-list-muted">Danh mục: <strong>${categories.length}</strong></p>
        </div>
      </div>
      <div class="admin-panel-card" style="margin-top:14px"><h3>Đơn hàng gần đây</h3>
        <div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Thời gian</th><th>Số món</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead><tbody>${recentOrders}</tbody></table></div>
      </div>
    </div>`;
  } catch (error) {
    if (adminPage !== "reports") return;
    content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">THỐNG KÊ CỬA HÀNG</span><h1>Báo cáo doanh thu</h1><p>${escapeHtml(error.message || "Không thể tải báo cáo")}</p></div></div></div>`;
    showToast(error.message || "Không thể tải báo cáo doanh thu");
  }
}

let adminPage = "overview";
let adminVisibleCount = 24;
const adminMenus = {
  admin: [
    ["overview", "Tổng quan", "▦"],
    ["inventory", "Quản lý sản phẩm", "▤"],
    ["categories", "Quản lý danh mục", "▧"],
    ["orders", "Quản lý đơn hàng", "▣"],
    ["customers", "Quản lý khách hàng", "♙"],
    ["staff", "Quản lý nhân viên", "♟"],
    ["reports", "Báo cáo doanh thu", "▥"],
    ["settings", "Cài đặt hệ thống", "⚙"]
  ],
  staff: [
    ["workOverview", "Tổng quan công việc", "▦"],
    ["orders", "Quản lý đơn hàng", "▣"],
    ["stock", "Kiểm tra tồn kho", "▤"],
    ["customerLookup", "Tra cứu khách hàng", "♙"],
    ["orderHistory", "Lịch sử xử lý đơn", "◷"]
  ]
};

function isAdmin() { return currentUser?.role === "admin"; }

function renderAdminMenu() {
  const role = currentUser?.role;
  const menu = adminMenus[role];
  if (!menu) return;
  $("adminMenuTitle").textContent = role === "admin" ? "MENU QUẢN TRỊ" : "MENU NHÂN VIÊN";
  $("adminMenu").innerHTML = menu.map(([page, label, icon]) =>
    `<button data-admin-page="${page}"><span class="admin-menu-icon">${icon}</span>${label}${page === "inventory" ? `<b>${products.length}</b>` : ""}</button>`
  ).join("");
  if (!menu.some(([page]) => page === adminPage)) adminPage = role === "admin" ? "overview" : "workOverview";
  $("adminMenu").querySelector(`[data-admin-page="${adminPage}"]`)?.classList.add("active");
}

async function fetchManagementOrders() {
  const response = await fetch("/api/management/orders");
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Không thể tải đơn hàng");
  }
  return response.json();
}

function renderOrderRows(orderList, showActions) {
  if (!orderList.length) return `<tr><td colspan="7" class="admin-empty">Chưa có đơn hàng.</td></tr>`;
  return orderList.map(order => `<tr>
    <td>#${order.id}</td>
    <td><strong>${escapeHtml(order.customerName)}</strong><br><span class="admin-list-muted">${escapeHtml(order.customerEmail)}</span></td>
    <td>${new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(order.orderDate))}</td>
    <td>${order.itemCount}</td>
    <td><strong>${formatPrice(order.totalAmount)}</strong></td>
    <td><span class="admin-status${order.status === "Processing" ? " pending" : order.status === "Cancelled" ? " danger" : ""}">${order.status === "Processing" ? "Đang xử lý" : order.status === "Completed" ? "Đã giao" : "Đã hủy"}</span></td>
    <td><button class="admin-action-button" data-order-history="${order.id}">Lịch sử</button>
      ${showActions ? `<select class="admin-order-status" data-order-status="${order.id}" data-current-status="${order.status}" aria-label="Chọn trạng thái đơn #${order.id}">
        <option value="Processing"${order.status === "Processing" ? " selected" : ""}>Đang xử lý</option>
        <option value="Completed"${order.status === "Completed" ? " selected" : ""}>Đơn đã giao</option>
        <option value="Cancelled"${order.status === "Cancelled" ? " selected" : ""}>Hủy đơn hàng</option>
      </select>` : ""}</td>
  </tr>`).join("");
}

async function renderOrdersPage(content, historyOnly = false) {
  content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">VẬN HÀNH ĐƠN HÀNG</span><h1>${historyOnly ? "Lịch sử xử lý đơn" : "Quản lý đơn hàng"}</h1><p>Đang tải dữ liệu từ SQL Server...</p></div></div></div>`;
  try {
    const orderList = await fetchManagementOrders();
    if (adminPage !== (historyOnly ? "orderHistory" : "orders")) return;
    const processingCount = orderList.filter(order => order.status === "Processing").length;
    content.innerHTML = `<div class="admin-simple-page">
      <div class="admin-simple-header"><div><span class="admin-breadcrumb">VẬN HÀNH ĐƠN HÀNG</span><h1>${historyOnly ? "Lịch sử xử lý đơn" : "Quản lý đơn hàng"}</h1><p>${historyOnly ? "Theo dõi các trạng thái đã cập nhật của đơn hàng" : "Đơn mới đang ở trạng thái cần xử lý"}</p></div></div>
      <div class="admin-kpi-grid">
        <article class="admin-kpi"><span>Tổng đơn tải về</span><strong>${orderList.length}</strong></article>
        <article class="admin-kpi"><span>Đang xử lý</span><strong>${processingCount}</strong></article>
        <article class="admin-kpi"><span>Đã giao</span><strong>${orderList.filter(order => order.status === "Completed").length}</strong></article>
        <article class="admin-kpi"><span>Đã hủy</span><strong>${orderList.filter(order => order.status === "Cancelled").length}</strong></article>
      </div>
      <div class="admin-panel-card"><div class="admin-toolbar"><input class="admin-search-input" id="orderSearch" type="search" placeholder="Tìm mã đơn, tên hoặc email khách hàng"><select id="orderStatusFilter"><option value="">Mọi trạng thái</option><option value="Processing">Đang xử lý</option><option value="Completed">Đơn đã giao</option><option value="Cancelled">Đã hủy</option></select></div>
        <div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Thời gian</th><th>Số loại hàng</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody id="managementOrderRows">${renderOrderRows(orderList, !historyOnly)}</tbody></table></div>
      </div><div class="admin-panel-card admin-history-panel" id="orderHistoryPanel" hidden></div></div>`;
    const applyFilters = () => {
      const term = $("orderSearch").value.trim().toLowerCase();
      const status = $("orderStatusFilter").value;
      const filtered = orderList.filter(order =>
        (!status || order.status === status)
        && (!term || `${order.id} ${order.customerName} ${order.customerEmail}`.toLowerCase().includes(term))
      );
      $("managementOrderRows").innerHTML = renderOrderRows(filtered, !historyOnly);
    };
    $("orderSearch").addEventListener("input", applyFilters);
    $("orderStatusFilter").addEventListener("change", applyFilters);
  } catch (error) {
    content.innerHTML = `<div class="admin-empty">${escapeHtml(error.message)}</div>`;
    showToast(error.message);
  }
}

async function renderCustomerTable(content, lookupOnly = false) {
  const customers = users.filter(user => user.role === "customer");
  const title = lookupOnly ? "Tra cứu khách hàng" : "Quản lý khách hàng";
  content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">HỒ SƠ NGƯỜI MUA</span><h1>${title}</h1><p>${customers.length} khách hàng trong hệ thống</p></div></div>
    <div class="admin-panel-card"><div class="admin-toolbar"><input class="admin-search-input" id="customerSearch" type="search" placeholder="Tìm theo tên hoặc email"></div>
    <div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th></tr></thead><tbody id="customerRows"></tbody></table></div></div></div>`;
  const drawRows = () => {
    const term = $("customerSearch").value.trim().toLowerCase();
    const matches = customers.filter(user => `${user.name} ${user.email}`.toLowerCase().includes(term));
    $("customerRows").innerHTML = matches.length
      ? matches.map(user => `<tr><td><strong>${escapeHtml(user.name)}</strong></td><td>${escapeHtml(user.email)}</td><td>Khách hàng</td></tr>`).join("")
      : `<tr><td colspan="3" class="admin-empty">Không tìm thấy khách hàng.</td></tr>`;
  };
  drawRows();
  $("customerSearch").addEventListener("input", drawRows);
}

async function renderDashboard(content, workOnly = false) {
  const title = workOnly ? "Tổng quan công việc" : "Tổng quan cửa hàng";
  content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">${workOnly ? "BẢNG CÔNG VIỆC" : "TỔNG QUAN QUẢN TRỊ"}</span><h1>${title}</h1><p>Đang tổng hợp dữ liệu cửa hàng...</p></div></div></div>`;
  try {
    const orderList = await fetchManagementOrders();
    if (adminPage !== (workOnly ? "workOverview" : "overview")) return;
    const lowStock = products.filter(product => product.stock < 10);
    const processing = orderList.filter(order => order.status === "Processing");
    const customers = users.filter(user => user.role === "customer");
    const managerCards = `<article class="admin-kpi"><span>Sản phẩm</span><strong>${products.length}</strong></article>
      <article class="admin-kpi"><span>Danh mục</span><strong>${categories.length}</strong></article>
      <article class="admin-kpi"><span>Đơn cần xử lý</span><strong>${processing.length}</strong></article>
      <article class="admin-kpi"><span>Tồn kho thấp</span><strong>${lowStock.length}</strong></article>`;
    const staffCards = `<article class="admin-kpi"><span>Đơn cần xử lý</span><strong>${processing.length}</strong></article>
      <article class="admin-kpi"><span>Đơn đã hoàn tất</span><strong>${orderList.filter(order => order.status === "Completed").length}</strong></article>
      <article class="admin-kpi"><span>Sản phẩm tồn thấp</span><strong>${lowStock.length}</strong></article>
      <article class="admin-kpi"><span>Khách hàng</span><strong>${customers.length}</strong></article>`;
    content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">${workOnly ? "BẢNG CÔNG VIỆC" : "TỔNG QUAN QUẢN TRỊ"}</span><h1>${title}</h1><p>Dữ liệu được tải trực tiếp từ SQL Server</p></div></div>
      <div class="admin-kpi-grid">${workOnly ? staffCards : managerCards}</div>
      <div class="admin-detail-layout"><div class="admin-panel-card"><h3>${workOnly ? "Đơn hàng cần xử lý" : "Đơn hàng mới nhất"}</h3>
        <div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày đặt</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead><tbody>
        ${(workOnly ? processing : orderList.slice(0, 8)).map(order => `<tr><td>#${order.id}</td><td>${escapeHtml(order.customerName)}</td><td>${new Intl.DateTimeFormat("vi-VN", { dateStyle: "short" }).format(new Date(order.orderDate))}</td><td>${formatPrice(order.totalAmount)}</td><td>${order.status === "Processing" ? "Đang xử lý" : order.status === "Completed" ? "Đã giao" : "Đã hủy"}</td></tr>`).join("") || `<tr><td colspan="5" class="admin-empty">Chưa có đơn hàng.</td></tr>`}
        </tbody></table></div></div>
        <div class="admin-panel-card"><h3>${workOnly ? "Cần kiểm tra tồn kho" : "Sản phẩm sắp hết"}</h3>
          ${lowStock.slice(0, 8).map(product => `<p class="admin-dashboard-row"><span>${escapeHtml(product.name)}</span><strong class="${product.stock === 0 ? "admin-status danger" : "admin-status pending"}">${product.stock} còn</strong></p>`).join("") || `<p class="admin-list-muted">Tồn kho các sản phẩm đang ổn định.</p>`}
          <div class="admin-shortcuts">${(workOnly ? [["orders","Quản lý đơn hàng"],["stock","Kiểm tra tồn kho"],["customerLookup","Tra cứu khách hàng"]] : [["inventory","Quản lý sản phẩm"],["categories","Quản lý danh mục"],["orders","Quản lý đơn hàng"]]).map(([page,label]) => `<button class="admin-action-button" data-go-admin-page="${page}">${label}</button>`).join("")}</div>
        </div></div></div>`;
  } catch (error) {
    content.innerHTML = `<div class="admin-empty">${escapeHtml(error.message)}</div>`;
    showToast(error.message);
  }
}

async function renderCategoryManagement(content) {
  const categoryResponse = await fetch("/api/categories");
  if (!categoryResponse.ok) throw new Error("Không thể tải danh mục");
  const categoryList = await categoryResponse.json();
  categories = categoryList.map(category => category.name);
  content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">DANH MỤC HÀNG HÓA</span><h1>Quản lý danh mục</h1><p>Thêm, đổi tên hoặc xóa danh mục chưa có sản phẩm</p></div></div>
    <div class="admin-panel-card"><form class="admin-inline-form" id="categoryForm"><label>Tên danh mục mới<input id="newCategoryName" type="text" maxlength="100" required placeholder="Ví dụ: Đồ gia dụng"></label><button class="admin-add-button" type="submit">Thêm danh mục</button></form>
    <div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Tên danh mục</th><th>Số sản phẩm</th><th>Thao tác</th></tr></thead><tbody>${categoryList.map(category => {
      const count = products.filter(product => product.category === category.name).length;
      return `<tr><td><strong>${escapeHtml(category.name)}</strong></td><td>${count}</td><td><button class="admin-action-button" data-category-edit="${category.id}" data-category-name="${escapeHtml(category.name)}">Đổi tên</button><button class="admin-action-button" data-category-delete="${category.id}">Xóa</button></td></tr>`;
    }).join("")}</tbody></table></div></div></div>`;
  $("categoryForm").addEventListener("submit", async event => {
    event.preventDefault();
    await saveCategory("/api/admin/categories", "POST", { name: $("newCategoryName").value });
  });
}

async function saveCategory(url, method, body) {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Không thể lưu danh mục");
    }
    await loadProductsFromSqlServer();
    switchAdminPage("categories");
    showToast("Đã cập nhật danh mục");
  } catch (error) { showToast(error.message); }
}

function renderStockCheck(content) {
  const sortedProducts = [...products].sort((a, b) => a.stock - b.stock);
  content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">KIỂM SOÁT TỒN KHO</span><h1>Kiểm tra tồn kho</h1><p>Nhân viên có thể tra cứu số lượng; thay đổi thông tin sản phẩm do quản trị viên thực hiện</p></div></div>
    <div class="admin-kpi-grid"><article class="admin-kpi"><span>Tổng sản phẩm</span><strong>${products.length}</strong></article><article class="admin-kpi"><span>Sắp hết (dưới 10)</span><strong>${products.filter(item => item.stock > 0 && item.stock < 10).length}</strong></article><article class="admin-kpi"><span>Hết hàng</span><strong>${products.filter(item => item.stock === 0).length}</strong></article><article class="admin-kpi"><span>Tổng tồn kho</span><strong>${products.reduce((sum, item) => sum + item.stock, 0)}</strong></article></div>
    <div class="admin-panel-card"><div class="admin-toolbar"><input class="admin-search-input" id="stockSearch" type="search" placeholder="Tìm sản phẩm hoặc danh mục"></div><div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Tồn kho</th><th>Tình trạng</th></tr></thead><tbody id="stockRows"></tbody></table></div></div></div>`;
  const drawRows = () => {
    const term = $("stockSearch").value.trim().toLowerCase();
    const matches = sortedProducts.filter(item => `${item.name} ${item.category}`.toLowerCase().includes(term));
    $("stockRows").innerHTML = matches.map(item => `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.category)}</td><td>${formatPrice(item.price)}</td><td>${item.stock}</td><td><span class="admin-status${item.stock === 0 ? " danger" : item.stock < 10 ? " pending" : ""}">${item.stock === 0 ? "Hết hàng" : item.stock < 10 ? "Sắp hết" : "Còn hàng"}</span></td></tr>`).join("")
      || `<tr><td colspan="5" class="admin-empty">Không tìm thấy sản phẩm.</td></tr>`;
  };
  drawRows();
  $("stockSearch").addEventListener("input", drawRows);
}

async function renderStaffManagement(content) {
  const staff = users.filter(user => user.role === "staff");
  content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">PHÂN QUYỀN HỆ THỐNG</span><h1>Quản lý nhân viên</h1><p>${staff.length} tài khoản nhân viên</p></div></div>
    <div class="admin-panel-card"><h3>Tạo tài khoản nhân viên</h3><form class="admin-inline-form" id="staffForm"><label>Họ tên<input id="staffName" required maxlength="150"></label><label>Email<input id="staffEmail" type="email" required maxlength="150"></label><label>Mật khẩu tạm<input id="staffPassword" type="password" minlength="6" required></label><button class="admin-add-button" type="submit">Thêm nhân viên</button></form>
    <div style="overflow-x:auto"><table class="admin-mini-table"><thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th></tr></thead><tbody>${staff.map(user => `<tr><td><strong>${escapeHtml(user.name)}</strong></td><td>${escapeHtml(user.email)}</td><td>Nhân viên</td></tr>`).join("") || `<tr><td colspan="3" class="admin-empty">Chưa có tài khoản nhân viên.</td></tr>`}</tbody></table></div></div></div>`;
  $("staffForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: $("staffName").value, email: $("staffEmail").value, password: $("staffPassword").value })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Không thể tạo tài khoản nhân viên");
      }
      users = await (await fetch("/api/users")).json();
      await renderStaffManagement(content);
      showToast("Đã tạo tài khoản nhân viên");
    } catch (error) { showToast(error.message); }
  });
}

async function renderSystemSettings(content) {
  content.innerHTML = `<div class="admin-empty">Đang tải cài đặt...</div>`;
  try {
    const response = await fetch("/api/admin/settings");
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Không thể tải cài đặt");
    }
    const settings = await response.json();
    content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">CẤU HÌNH CỬA HÀNG</span><h1>Cài đặt hệ thống</h1><p>Thông tin này được lưu trong SQL Server</p></div></div>
      <div class="admin-panel-card"><form class="admin-settings-form" id="settingsForm">
        <label>Tên cửa hàng<input id="settingShopName" maxlength="150" required value="${escapeHtml(settings.shopName)}"></label>
        <label>Email hỗ trợ<input id="settingSupportEmail" type="email" maxlength="150" required value="${escapeHtml(settings.supportEmail)}"></label>
        <label>Số điện thoại hỗ trợ<input id="settingSupportPhone" maxlength="30" required value="${escapeHtml(settings.supportPhone)}"></label>
        <label>Thông báo cửa hàng<textarea id="settingNotice" maxlength="500" rows="4">${escapeHtml(settings.notice)}</textarea></label>
        <button class="admin-add-button" type="submit">Lưu cài đặt</button>
      </form></div></div>`;
    $("settingsForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        const saveResponse = await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shopName: $("settingShopName").value,
            supportEmail: $("settingSupportEmail").value,
            supportPhone: $("settingSupportPhone").value,
            notice: $("settingNotice").value
          })
        });
        if (!saveResponse.ok) {
          const error = await saveResponse.json();
          throw new Error(error.message || "Không thể lưu cài đặt");
        }
        showToast("Đã lưu cài đặt hệ thống");
      } catch (error) { showToast(error.message); }
    });
  } catch (error) {
    content.innerHTML = `<div class="admin-empty">${escapeHtml(error.message)}</div>`;
    showToast(error.message);
  }
}

function switchAdminPage(page) {
  const allowedPages = adminMenus[currentUser?.role]?.map(item => item[0]) || [];
  if (!allowedPages.includes(page)) page = isAdmin() ? "overview" : "workOverview";
  adminPage = page;
  renderAdminMenu();
  const content = $("adminContent");
  if (page === "overview" || page === "workOverview") {
    renderDashboard(content, page === "workOverview");
  } else if (page === "inventory") {
    content.innerHTML = `<div class="admin-title-row"><div><span class="admin-breadcrumb">KHO HÀNG HÓA</span><h1>Quản lý sản phẩm</h1><p>${products.length} sản phẩm • ${products.reduce((sum, item) => sum + item.stock, 0)} món trong kho</p></div><button class="admin-add-button" id="addProductButton">+ Thêm sản phẩm</button></div>
      <div class="admin-toolbar"><select id="adminCategoryFilter"><option value="Tất cả">Tất cả danh mục</option>${categories.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}</select><select id="adminSortFilter"><option value="newest">Mặc định</option><option value="priceAsc">Giá thấp đến cao</option><option value="priceDesc">Giá cao đến thấp</option></select><span class="admin-result-count" id="adminResultCount"></span></div>
      <div class="admin-book-grid" id="adminTableBody"></div>`;
    $("addProductButton").addEventListener("click", () => openModal());
    $("adminCategoryFilter").addEventListener("change", () => { adminVisibleCount = 24; renderAdmin(""); });
    $("adminSortFilter").addEventListener("change", () => { adminVisibleCount = 24; renderAdmin(""); });
    renderAdmin("");
  } else if (page === "categories") {
    renderCategoryManagement(content).catch(error => {
      content.innerHTML = `<div class="admin-empty">${escapeHtml(error.message)}</div>`;
      showToast(error.message);
    });
  } else if (page === "orders" || page === "orderHistory") {
    renderOrdersPage(content, page === "orderHistory");
  } else if (page === "customers" || page === "customerLookup") {
    renderCustomerTable(content, page === "customerLookup");
  } else if (page === "stock") {
    renderStockCheck(content);
  } else if (page === "staff") {
    renderStaffManagement(content);
  } else if (page === "reports") {
    content.innerHTML = `<div class="admin-simple-page"><div class="admin-simple-header"><div><span class="admin-breadcrumb">THỐNG KÊ CỬA HÀNG</span><h1>Báo cáo doanh thu</h1><p>Đang tải dữ liệu từ SQL Server...</p></div></div></div>`;
    loadRevenueReport(content);
  } else if (page === "settings") {
    renderSystemSettings(content);
  }
}

document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", () => {
  if (link.dataset.view === "wishlist" && !requireLogin()) return;
  switchView(link.dataset.view);
}));
$("adminMenu").addEventListener("click", event => {
  const button = event.target.closest("[data-admin-page]");
  if (button) switchAdminPage(button.dataset.adminPage);
});
$("adminBackHome").addEventListener("click", () => switchView("home"));

$("categoryTabs").addEventListener("click", event => {
  const tab = event.target.closest(".category-tab");
  if (!tab) return;
  currentCategory = tab.dataset.category;
  document.querySelectorAll(".category-tab").forEach(button => button.classList.toggle("active", button === tab));
  renderProducts();
});
$("searchInput").addEventListener("input", renderProducts);
$("searchToggle").addEventListener("click", () => {
  $("searchField").classList.toggle("open");
  if ($("searchField").classList.contains("open")) $("searchInput").focus();
});
$("heroPrev").addEventListener("click", () => showHeroSlide(heroIndex - 1));
$("heroNext").addEventListener("click", () => showHeroSlide(heroIndex + 1));
$("heroDots").addEventListener("click", event => {
  const dot = event.target.closest("[data-slide-dot]");
  if (dot) showHeroSlide(Number(dot.dataset.slideDot));
});
document.querySelectorAll("[data-home-shop]").forEach(button => {
  button.addEventListener("click", () => switchView("shop"));
});
$("homeViewAll").addEventListener("click", () => switchView("shop"));
$("viewAllButton").addEventListener("click", () => {
  currentCategory = "Tất cả";
  document.querySelectorAll(".category-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.category === "Tất cả"));
  renderProducts();
});

async function updateManagedOrderStatus(orderId, status) {
  try {
    const response = await fetch(`/api/management/orders/${orderId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Không thể cập nhật đơn hàng");
    }
    if (status === "Cancelled" || status === "Processing") await loadProductsFromSqlServer();
    await renderOrdersPage($("adminContent"), adminPage === "orderHistory");
    showToast(status === "Completed" ? "Đã giao đơn hàng" : status === "Cancelled" ? "Đã hủy đơn và hoàn lại tồn kho" : "Đã chuyển đơn sang đang xử lý");
  } catch (error) { showToast(error.message); }
}

async function showOrderHistory(orderId) {
  const panel = $("orderHistoryPanel");
  if (!panel) return;
  panel.hidden = false;
  panel.innerHTML = `<h3>Lịch sử đơn #${orderId}</h3><p class="admin-list-muted">Đang tải...</p>`;
  try {
    const response = await fetch(`/api/management/orders/${orderId}/history`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Không thể tải lịch sử đơn hàng");
    }
    const events = await response.json();
    panel.innerHTML = `<h3>Lịch sử xử lý đơn #${orderId}</h3>${events.length
      ? `<div class="admin-history-list">${events.map(item => `<div class="admin-history-event"><strong>${item.previousStatus ? `${escapeHtml(item.previousStatus)} → ` : ""}${escapeHtml(item.newStatus)}</strong><span>${new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.changedAt))}</span><small>Người xử lý: ${escapeHtml(item.changedBy)}</small></div>`).join("")}</div>`
      : `<p class="admin-list-muted">Chưa có lịch sử xử lý.</p>`}`;
  } catch (error) {
    panel.innerHTML = `<h3>Lịch sử đơn #${orderId}</h3><p class="admin-list-muted">${escapeHtml(error.message)}</p>`;
  }
}

document.addEventListener("click", async event => {
  const detail = event.target.closest("[data-detail]");
  if (detail) switchView("detail", Number(detail.dataset.detail));
  const add = event.target.closest("[data-add], [data-detail-add]");
  if (add) addToCart(Number(add.dataset.add || add.dataset.detailAdd));
  const wishlistButton = event.target.closest("[data-wishlist], [data-detail-wishlist]");
  if (wishlistButton) toggleWishlist(Number(wishlistButton.dataset.wishlist || wishlistButton.dataset.detailWishlist));
  if (event.target.id === "backToShop") switchView("shop");

  const pageShortcut = event.target.closest("[data-go-admin-page]");
  if (pageShortcut) switchAdminPage(pageShortcut.dataset.goAdminPage);
  const orderHistoryButton = event.target.closest("[data-order-history]");
  if (orderHistoryButton) showOrderHistory(Number(orderHistoryButton.dataset.orderHistory));

  const categoryEditButton = event.target.closest("[data-category-edit]");
  if (categoryEditButton) {
    const name = prompt("Nhập tên danh mục mới:", categoryEditButton.dataset.categoryName);
    if (name?.trim()) await saveCategory(`/api/admin/categories/${categoryEditButton.dataset.categoryEdit}`, "PUT", { name });
  }
  const categoryDeleteButton = event.target.closest("[data-category-delete]");
  if (categoryDeleteButton && confirm("Bạn có chắc muốn xóa danh mục này?"))
    await saveCategory(`/api/admin/categories/${categoryDeleteButton.dataset.categoryDelete}`, "DELETE");
});

document.addEventListener("change", event => {
  const statusSelect = event.target.closest("[data-order-status]");
  if (!statusSelect) return;

  const status = statusSelect.value;
  const previousStatus = statusSelect.dataset.currentStatus;
  if (status === "Cancelled" && previousStatus !== "Cancelled"
    && !confirm("Bạn có chắc muốn hủy đơn và hoàn số lượng về kho?")) {
    statusSelect.value = previousStatus;
    return;
  }

  updateManagedOrderStatus(
    Number(statusSelect.dataset.orderStatus),
    status
  );
});

$("cartToggle").addEventListener("click", openCart);
$("closeCart").addEventListener("click", closeCart);
$("overlay").addEventListener("click", closeCart);
$("cartItems").addEventListener("click", event => {
  const decrease = event.target.closest("[data-decrease]");
  const increase = event.target.closest("[data-increase]");
  const remove = event.target.closest("[data-remove]");
  if (decrease) changeCartQuantity(Number(decrease.dataset.decrease), -1);
  if (increase) {
    const id = Number(increase.dataset.increase);
    const product = products.find(item => item.id === id);
    const item = cart.find(entry => entry.id === id);
    if (product && item && item.quantity >= product.stock) showToast("Đã đạt số lượng tồn kho");
    else changeCartQuantity(id, 1);
  }
  if (remove) {
    cart = cart.filter(item => item.id !== Number(remove.dataset.remove));
    persistCart().then(renderCart).catch(error => showToast(error.message));
  }
});
$("checkoutButton").addEventListener("click", async () => {
  if (!requireLogin()) return;
  if (!cart.length) {
    showToast("Giỏ hàng đang trống");
    return;
  }

  const checkoutButton = $("checkoutButton");
  checkoutButton.disabled = true;
  try {
    const response = await fetch("/api/me/orders", { method: "POST" });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Không thể tạo đơn hàng");
    }

    const order = await response.json();
    cart = [];
    renderCart();
    closeCart();
    try {
      await loadProductsFromSqlServer();
    } catch (error) {
      showToast(`Đơn #${order.id} đã lưu, nhưng không tải lại được tồn kho: ${error.message}`);
      return;
    }
    showToast(`Đã ghi nhận đơn #${order.id}: ${formatPrice(order.totalAmount)} (thanh toán mô phỏng)`);
  } catch (error) {
    showToast(error.message || "Không thể kết nối máy chủ để tạo đơn hàng");
  } finally {
    checkoutButton.disabled = false;
  }
});

$("accountToggle").addEventListener("click", () => $("accountMenu").classList.toggle("open"));
$("avatarButton").addEventListener("click", () => $("accountMenu").classList.toggle("open"));
$("openAuthModal").addEventListener("click", () => openAuth("login"));
$("closeAuthModal").addEventListener("click", closeAuth);
$("authModal").addEventListener("click", event => { if (event.target.id === "authModal") closeAuth(); });
document.querySelectorAll(".auth-tab").forEach(button => button.addEventListener("click", () => setAuthTab(button.dataset.authTab)));
document.querySelectorAll(".demo-account").forEach(button => button.addEventListener("click", () => {
  $("loginEmail").value = button.dataset.demoEmail;
  $("loginPassword").value = button.dataset.demoPassword;
  $("loginForm").requestSubmit();
}));

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    if (!response.ok) {
      const result = await response.json();
      showToast(result.message || "Email hoặc mật khẩu không đúng");
      return;
    }
    const serverUser = await response.json();
    currentUser = serverUser;
    await loadAccountData();
    closeAuth();
    $("accountMenu").classList.remove("open");
    updateAccountUI();
    renderCart();
    renderWishlist();
    showToast(`Xin chào, ${serverUser.name}`);
    return;
  } catch (error) {
    showToast("Không thể kết nối máy chủ ASP.NET");
    return;
  }
});

$("registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim().toLowerCase();
  const password = $("registerPassword").value;
  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    if (!response.ok) {
      const result = await response.json();
      showToast(result.message || "Đăng ký không thành công");
      return;
    }
    const serverUser = await response.json();
    currentUser = serverUser;
    await loadAccountData();
    closeAuth();
    $("accountMenu").classList.remove("open");
    updateAccountUI();
    renderCart();
    renderWishlist();
    showToast("Tạo tài khoản thành công");
    return;
  } catch (error) {
    showToast("Không thể kết nối máy chủ ASP.NET");
    return;
  }
});

$("logoutButton").addEventListener("click", async () => {
  currentUser = null;
  try {
    await fetch("/api/logout", { method: "POST" });
  } catch (error) {
    showToast("Không thể kết nối máy chủ ASP.NET");
  }
  cart = [];
  wishlist = [];
  renderCart();
  updateAccountUI();
  $("accountMenu").classList.remove("open");
  switchView("home");
  showToast("Đã đăng xuất");
});

document.querySelectorAll("[data-menu-view]").forEach(button => button.addEventListener("click", () => {
  $("accountMenu").classList.remove("open");
  switchView(button.dataset.menuView);
}));

$("addProductButton").addEventListener("click", () => openModal());
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
$("productModal").addEventListener("click", event => { if (event.target.id === "productModal") closeModal(); });
$("productCategory").addEventListener("change", () => {
  const isNew = $("productCategory").value === "__new_category__";
  $("newCategoryName").hidden = !isNew;
  if (isNew) $("newCategoryName").focus();
});
$("productImageFile").addEventListener("change", () => {
  const file = $("productImageFile").files[0];
  if (!file) return;
  readImageFile(file).then(imageUrl => {
    $("productImagePreview").src = imageUrl;
    $("productImagePreview").hidden = false;
  });
});
$("productForm").addEventListener("submit", async event => {
  event.preventDefault();
  const idValue = $("productId").value;
  let category = $("productCategory").value;
  if (category === "__new_category__") {
    category = $("newCategoryName").value.trim();
    if (!category) {
      showToast("Vui lòng nhập tên danh mục mới");
      $("newCategoryName").focus();
      return;
    }
  }
  if (!categories.includes(category)) {
    categories.push(category);
    refreshCategoryControls(category);
  }
  let image = $("productImage").value.trim();
  const selectedFile = $("productImageFile").files[0];
  if (selectedFile) image = await readImageFile(selectedFile);
  if (!image) {
    showToast("Vui lòng chọn hình ảnh sản phẩm");
    $("productImageFile").focus();
    return;
  }
  const data = {
    id: idValue ? Number(idValue) : 0,
    name: $("productName").value.trim(),
    category,
    price: Number($("productPrice").value),
    stock: Number($("productStock").value),
    image,
    description: $("productDescription").value.trim()
  };
  try {
    const savedProduct = await saveProductToServer(data);
    if (idValue) products[products.findIndex(product => product.id === Number(idValue))] = savedProduct;
    else products.unshift(savedProduct);
  } catch (error) {
    showToast(error.message);
    return;
  }
  closeModal();
  renderProducts();
  renderAdmin("");
  showToast(idValue ? "Đã cập nhật sản phẩm" : "Đã thêm sản phẩm");
});
document.addEventListener("click", async event => {
  const edit = event.target.closest("[data-edit]");
  const remove = event.target.closest("[data-delete]");
  if (edit) openModal(products.find(product => product.id === Number(edit.dataset.edit)));
  if (remove && confirm("Bạn có chắc muốn xóa sản phẩm này?")) {
    const id = Number(remove.dataset.delete);
    let response;
    try {
      response = await fetch(`/api/products/${id}`, { method: "DELETE" });
    } catch (error) {
      showToast("Không thể kết nối máy chủ SQL Server");
      return;
    }
    if (!response.ok) {
      const error = await response.json();
      showToast(error.message || "Không thể xóa sản phẩm");
      return;
    }
    products = products.filter(product => product.id !== id);
    cart = cart.filter(item => item.id !== id);
    wishlist = wishlist.filter(item => item !== id);
    try {
      await Promise.all([persistCart(), persistWishlist()]);
    } catch (error) {
      showToast(error.message);
    }
    renderProducts(); renderCart(); renderWishlist();
    renderAdmin("");
    showToast("Đã xóa sản phẩm");
  }
});
$("adminCategoryFilter").addEventListener("change", () => renderAdmin(""));
$("adminSortFilter").addEventListener("change", () => renderAdmin(""));

function handleRoute() {
  const parts = location.hash.replace("#", "").split("/");
  const view = parts[0] || "home";
  if (view === "wishlist" && !currentUser) {
    switchView("home");
    openAuth("login");
  } else if (view === "detail") {
    switchView("detail", Number(parts[1]));
  } else {
    switchView(view);
  }
}

async function loadProductsFromSqlServer() {
  const [productResponse, categoryResponse] = await Promise.all([
    fetch("/api/products"),
    fetch("/api/categories")
  ]);
  if (!productResponse.ok || !categoryResponse.ok) throw new Error("Không thể tải dữ liệu cửa hàng từ SQL Server");
  products = await productResponse.json();
  categories = (await categoryResponse.json()).map(category => category.name);
  refreshCategoryControls();
  renderProducts();
  renderBestSellers();
  if (adminPage === "inventory") renderAdmin("");
}

async function initializeApplication() {
  try {
    const [sessionResponse] = await Promise.all([
      fetch("/api/session"),
      loadProductsFromSqlServer()
    ]);
    if (!sessionResponse.ok) throw new Error("Không thể kiểm tra phiên đăng nhập");
    const session = await sessionResponse.json();
    if (session.authenticated) {
      currentUser = session;
      await loadAccountData();
    }
    updateAccountUI();
    renderCart();
    renderWishlist();
    handleRoute();
    if (currentUser && ["admin", "staff"].includes(currentUser.role)) switchAdminPage(adminPage);
  } catch (error) {
    showToast(error.message || "Không thể kết nối máy chủ SQL Server");
  }
}

renderProducts();
renderBestSellers();
renderCart();
renderAdmin();
updateAccountUI();
refreshCategoryControls();
showHeroSlide(0);
initializeApplication();
window.addEventListener("hashchange", handleRoute);
