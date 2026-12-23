/* ================= IMAGE / ICON ASSET RESOLVER =================
   Drop any picture into the images/ folder to replace an icon or photo.
   - Icons:    images/<name>.png|jpg|jpeg|svg|webp|gif  (e.g. images/search.png)
   - Photos:   images/<name>.jpg by default, any other format also works
   - Nothing found => the original SVG/text (or a clean empty space) is kept.
   Uses <img> probing, so it works on file:// and on a local server.      */
const ASSET_EXTS = ['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'];
const PHOTO_EXTS = ['jpg', 'png', 'jpeg', 'webp', 'gif', 'svg'];
const assetCache = new Map();

function resolveAsset(name) {
  if (assetCache.has(name)) return assetCache.get(name);
  const promise = new Promise((resolve) => {
    let i = 0;
    const tryNext = () => {
      if (i >= ASSET_EXTS.length) { resolve(null); return; }
      const url = `images/${name}.${ASSET_EXTS[i++]}`;
      const probe = new Image();
      probe.onload = () => resolve(url);
      probe.onerror = tryNext;
      probe.src = url;
    };
    tryNext();
  });
  assetCache.set(name, promise);
  return promise;
}

function makeAssetImg(name, width, height) {
  const img = document.createElement('img');
  img.setAttribute('data-asset', name);
  img.setAttribute('data-asset-done', '1');
  img.alt = '';
  if (width) img.setAttribute('width', width);
  if (height) img.setAttribute('height', height);
  return img;
}

function applyAsset(el) {
  const name = el.getAttribute('data-asset');
  if (!name || el.getAttribute('data-asset-done')) return;
  el.setAttribute('data-asset-done', '1');
  resolveAsset(name).then((url) => {
    if (!url || !el.isConnected) return;
    const tag = el.tagName.toLowerCase();
    if (tag === 'svg') {
      // swap the inline SVG for the picture, keeping the exact same size
      const img = makeAssetImg(name, el.getAttribute('width'), el.getAttribute('height'));
      img.src = url;
      el.replaceWith(img);
    } else if (tag === 'img') {
      el.src = url;
    } else {
      // text/icon container (avatar, stars, hamburger, confirm tick...)
      const img = makeAssetImg(name);
      img.src = url;
      el.textContent = '';
      el.appendChild(img);
    }
  });
}

function applyAssets(root) {
  (root || document).querySelectorAll('[data-asset]').forEach(applyAsset);
}

/* Featured tile: drop images/featured-bg.* to replace the brown background */
function applyBackgroundAsset(el) {
  const name = el.getAttribute('data-bg');
  if (!name || el.getAttribute('data-bg-done')) return;
  el.setAttribute('data-bg-done', '1');
  resolveAsset(name).then((url) => {
    if (!url || !el.isConnected) return;
    el.style.backgroundImage = `url("${url}")`;
    el.classList.add('has-bg');
  });
}

function applyBackgroundAssets(root) {
  (root || document).querySelectorAll('[data-bg]').forEach(applyBackgroundAsset);
}

/* ---------- Photos: any extension, natural "no image" when missing ---------- */
function setPhoto(img, url) {
  img._photoBase = null;
  img._photoTried = [];
  img.style.display = '';
  if (img.parentElement) img.parentElement.classList.remove('img-missing');
  img.src = url;
}

function watchPhotoError(img) {
  const src = img.getAttribute('src') || '';
  const m = /^(.*?)\.([A-Za-z0-9]+)$/.exec(src);
  if (!m || m[1].indexOf('images/') !== 0) return;
  const base = m[1];
  if (img._photoBase !== base) {
    img._photoBase = base;
    img._photoTried = [];
    img.style.display = '';
    if (img.parentElement) img.parentElement.classList.remove('img-missing');
  }
  const current = m[2].toLowerCase();
  if (img._photoTried.indexOf(current) === -1) img._photoTried.push(current);
  const next = PHOTO_EXTS.find((ext) => img._photoTried.indexOf(ext) === -1);
  if (next) { img.src = `${base}.${next}`; return; }
  // every format missing -> hide naturally, no broken-image icon
  img.style.display = 'none';
  if (img.parentElement) img.parentElement.classList.add('img-missing');
}

// error doesn't bubble, but capture on document still sees every <img> failure
document.addEventListener('error', (e) => {
  const el = e.target;
  if (el && el.tagName === 'IMG') watchPhotoError(el);
}, true);

// images that failed before this script ran (cached/404 during parsing)
document.querySelectorAll('img[src]').forEach((img) => {
  if (!img.complete || img.naturalWidth !== 0) return;
  const src = img.getAttribute('src') || '';
  if (src.indexOf('images/') !== 0) return;
  const confirm = new Image(); // re-check: a loaded file may just have no intrinsic size (SVG)
  confirm.onload = () => {};
  confirm.onerror = () => watchPhotoError(img);
  confirm.src = src;
});

/* ---------- Browser tab icon (images/favicon.ico / .png / .svg) ---------- */
function installFavicon() {
  const candidates = [
    ['images/favicon.ico', 'image/x-icon'],
    ['images/favicon.png', 'image/png'],
    ['images/favicon.svg', 'image/svg+xml']
  ];
  let i = 0;
  const tryNext = () => {
    if (i >= candidates.length) return;
    const href = candidates[i][0];
    const type = candidates[i][1];
    i += 1;
    const probe = new Image();
    probe.onload = () => {
      if (document.querySelector('link[rel~="icon"]')) return;
      const link = document.createElement('link');
      link.rel = 'icon';
      link.href = href;
      link.type = type;
      document.head.appendChild(link);
    };
    probe.onerror = tryNext;
    probe.src = href;
  };
  tryNext();
}

document.addEventListener('DOMContentLoaded', () => {

  /* ================= PRODUCT DATA ================= */
  const PRODUCTS = [
    { id: 'glazed-donut',     name: 'Glazed Donut',      price: 3.25, img: '../../images/donut-glazed.jpg',    desc: 'Classic yeast-raised donut, hand-dipped in a warm vanilla glaze while still fresh from the fryer.' },
    { id: 'cinnamon-roll',    name: 'Cinnamon Roll',     price: 3.75, img: '../../images/cinnamon-roll.jpg',    desc: 'Soft laminated dough rolled with brown sugar and cinnamon, finished with cream cheese icing.' },
    { id: 'choc-donut',       name: 'Choc. Donut',       price: 3.25, img: '../../images/chocolate-donut.jpg',       desc: 'Chocolate cake donut dipped in a dark chocolate ganache and left to set.' },
    { id: 'sugar-twist',      name: 'Sugar Twist',       price: 3.00, img: '../../images/sugar-twist.jpg',      desc: 'Twisted brioche dough, deep-fried until golden and rolled in cinnamon sugar.' },
    { id: 'fruit-tart',       name: 'Fruit Tart',        price: 4.50, img: '../../images/fruit-tart.jpg',       desc: 'Buttery tart shell with vanilla pastry cream, topped with seasonal fruit.' },
    { id: 'grissini',         name: 'Grissini',          price: 2.75, img: '../../images/grissini.jpg',         desc: 'Thin, crisp Italian breadsticks baked with olive oil and flaked sea salt.' },
    { id: 'berry-danish',     name: 'Berry Danish',      price: 4.00, img: '../../images/berry-danish.jpg',     desc: 'Flaky laminated pastry filled with a mixed berry compote.' },
    { id: 'sourdough-loaf',   name: 'Sourdough Loaf',    price: 6.50, img: '../../images/sour-dough.jpg',   desc: 'Naturally leavened sourdough, proofed for 24 hours for a deep, tangy crumb and crackling crust.' },
    { id: 'baguette',         name: 'Baguette',          price: 3.50, img: '../../images/bagguettes.jpg',         desc: 'Classic French baguette with a crisp crust and an airy, open crumb.' },
    { id: 'croissant',        name: 'Croissant',         price: 3.25, img: '../../images/croissants.jpg',        desc: 'All-butter croissant, laminated by hand and baked to a golden, flaky finish.' },
    { id: 'choc-croissant',   name: 'Choc. Croissant',   price: 3.75, img: '../../images/choc-croissants.jpg',   desc: 'Buttery croissant dough wrapped around two batons of dark chocolate.' },
    { id: 'bagel',            name: 'Bagel',             price: 2.50, img: '../../images/bagel.jpg',            desc: 'Boiled and baked New York–style bagel, chewy inside with a golden crust.' },
    { id: 'blueberry-muffin', name: 'Blueberry Muffin',  price: 3.50, img: '../../images/blueberry-mufin.jpg', desc: 'Moist vanilla muffin studded with wild blueberries and a crisp sugar top.' },
    { id: 'eclair',           name: 'Éclair',            price: 4.25, img: '../../images/eclair.jpg',           desc: 'Choux pastry piped and baked, filled with vanilla cream and topped with chocolate glaze.' },
    { id: 'macaron',          name: 'Macaron (Box of 3)',price: 5.50, img: '../../images/macaron.jpg',          desc: 'Delicate almond meringue shells sandwiching a silky ganache filling.' },
  ];
  const INITIAL_VISIBLE = 7; // plus the featured brand card makes 8 tiles in the first view
  const DELIVERY_FEE = 4.50;

  let showingAll = false;
  let cart = {}; // id -> quantity

  const money = (n) => `$${n.toFixed(2)}`;
  const productById = (id) => PRODUCTS.find(p => p.id === id);

  /* ================= RENDER PRODUCT GRID ================= */
  const grid = document.getElementById('product-grid');
  const seeAllBtn = document.getElementById('see-all');

  function cardHTML(p) {
    return `
      <div class="card" data-id="${p.id}" tabindex="0" role="button" aria-label="View details for ${p.name}">
        <div class="thumb">
          <img src="${p.img}" alt="${p.name}" loading="lazy">
          <button class="add-btn" data-id="${p.id}" aria-label="Add ${p.name} to cart">+</button>
        </div>
        <div class="card-label"><span class="name">${p.name}</span><span class="price">${money(p.price)}</span></div>
      </div>`;
  }

  const featuredHTML = `
    <div class="card-featured" data-bg="featured-bg">
      <div class="thumb" style="display:flex;align-items:center;justify-content:center;">
        <svg data-asset="featured-logo" width="52" height="52" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 2 L14 7 L19 7.5 L15.2 11 L16.3 16 L12 13.3 L7.7 16 L8.8 11 L5 7.5 L10 7 Z" fill="#1b1613"/>
        </svg>
      </div>
      <div class="featured-text">
        <div class="name">Maison Flour</div>
        <div class="tag">Baked Fresh Daily</div>
      </div>
    </div>`;

  function renderGrid() {
    const visibleProducts = showingAll ? PRODUCTS : PRODUCTS.slice(0, INITIAL_VISIBLE);
    let html = '';
    visibleProducts.forEach((p, i) => {
      html += cardHTML(p);
      if (i === 0) html += featuredHTML; // keep the brand tile in its original slot
    });
    grid.innerHTML = html;

    document.querySelectorAll('.grid > *').forEach((el, i) => {
      el.style.animationDelay = `${i * 50}ms`;
    });

    const remaining = PRODUCTS.length - INITIAL_VISIBLE;
    seeAllBtn.textContent = showingAll ? 'Show Less' : `See All (${remaining} more)`;

    wireCardEvents();
    applyAssets(grid);
    applyBackgroundAssets(grid);
  }

  function wireCardEvents() {
    grid.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => openProductModal(card.dataset.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProductModal(card.dataset.id);
        }
      });
    });
    grid.querySelectorAll('.add-btn').forEach(btn => {
      resolveAsset('add').then((url) => {
        if (!url || btn.querySelector('img') || btn.textContent.trim() !== '+') return;
        btn.textContent = '';
        const addImg = makeAssetImg('add');
        addImg.src = url;
        btn.appendChild(addImg);
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const product = productById(btn.dataset.id);
        addToCart(product.id, 1);
        bumpAddButton(btn);
        showToast(`${product.name} added to cart`);
      });
    });
  }

  function bumpAddButton(btn) {
    const img = btn.querySelector('img');
    if (img) {
      const originalSrc = img.src;
      btn.classList.add('added');
      resolveAsset('added').then((url) => {
        if (url && btn.classList.contains('added')) img.src = url;
      });
      setTimeout(() => {
        img.src = originalSrc;
        btn.classList.remove('added');
      }, 900);
      return;
    }
    const original = btn.textContent;
    btn.textContent = '✓';
    btn.classList.add('added');
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('added');
    }, 900);
  }

  seeAllBtn.addEventListener('click', () => {
    showingAll = !showingAll;
    renderGrid();
    if (!showingAll) {
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  renderGrid();

  /* ================= CART STATE ================= */
  const cartBadge = document.getElementById('cart-badge');

  function cartCount() {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  }
  function cartSubtotal() {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const p = productById(id);
      return sum + (p ? p.price * qty : 0);
    }, 0);
  }

  function addToCart(id, qty) {
    cart[id] = (cart[id] || 0) + qty;
    updateCartUI();
  }
  function setCartQty(id, qty) {
    if (qty <= 0) { delete cart[id]; }
    else { cart[id] = qty; }
    updateCartUI();
  }
  function removeFromCart(id) {
    delete cart[id];
    updateCartUI();
  }

  function updateCartUI() {
    const count = cartCount();
    cartBadge.textContent = count;
    cartBadge.classList.toggle('show', count > 0);
    cartBadge.classList.remove('bump');
    void cartBadge.offsetWidth;
    cartBadge.classList.add('bump');
    renderCartDrawer();
  }

  /* ================= CART DRAWER ================= */
  const cartDrawer = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const cartItemsEl = document.getElementById('cart-items');
  const cartEmptyEl = document.getElementById('cart-empty');
  const cartFooterEl = document.getElementById('cart-footer');
  const cartSubtotalEl = document.getElementById('cart-subtotal');

  function renderCartDrawer() {
    const entries = Object.entries(cart);
    if (entries.length === 0) {
      cartItemsEl.innerHTML = '<p class="cart-empty" id="cart-empty">Your cart is empty.</p>';
      cartFooterEl.style.display = 'none';
      return;
    }
    cartFooterEl.style.display = 'block';
    cartItemsEl.innerHTML = entries.map(([id, qty]) => {
      const p = productById(id);
      if (!p) return '';
      return `
        <div class="cart-item" data-id="${id}">
          <img src="${p.img}" alt="${p.name}">
          <div class="cart-item-info">
            <div class="cart-item-name">${p.name}</div>
            <div class="cart-item-price">${money(p.price)} each</div>
            <div class="cart-item-controls">
              <div class="qty-stepper qty-stepper-sm">
                <button type="button" class="qty-btn cart-qty-minus" data-id="${id}" aria-label="Decrease quantity">−</button>
                <span>${qty}</span>
                <button type="button" class="qty-btn cart-qty-plus" data-id="${id}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="cart-remove" data-id="${id}" aria-label="Remove ${p.name}">Remove</button>
            </div>
          </div>
          <div class="cart-item-total">${money(p.price * qty)}</div>
        </div>`;
    }).join('');

    cartItemsEl.querySelectorAll('.cart-qty-plus').forEach(btn => {
      btn.addEventListener('click', () => setCartQty(btn.dataset.id, (cart[btn.dataset.id] || 0) + 1));
    });
    cartItemsEl.querySelectorAll('.cart-qty-minus').forEach(btn => {
      btn.addEventListener('click', () => setCartQty(btn.dataset.id, (cart[btn.dataset.id] || 0) - 1));
    });
    cartItemsEl.querySelectorAll('.cart-remove').forEach(btn => {
      btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
    });

    cartSubtotalEl.textContent = money(cartSubtotal());
  }

  function openCart() {
    renderCartDrawer();
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('show');
    document.body.classList.add('no-scroll');
  }
  function closeCart() {
    cartDrawer.classList.remove('open');
    cartBackdrop.classList.remove('show');
    document.body.classList.remove('no-scroll');
  }

  document.getElementById('cart-btn').addEventListener('click', openCart);
  document.getElementById('cart-close').addEventListener('click', closeCart);
  cartBackdrop.addEventListener('click', closeCart);

  /* ================= PRODUCT DETAIL MODAL ================= */
  const productBackdrop = document.getElementById('product-modal-backdrop');
  const productImg = document.getElementById('product-modal-img');
  const productTitle = document.getElementById('product-modal-title');
  const productPrice = document.getElementById('product-modal-price');
  const productDesc = document.getElementById('product-modal-desc');
  const productQtyEl = document.getElementById('product-modal-qty');
  const productTotalEl = document.getElementById('product-modal-total');
  const productAddBtn = document.getElementById('product-modal-add');

  let modalProduct = null;
  let modalQty = 1;

  function openProductModal(id) {
    const p = productById(id);
    if (!p) return;
    modalProduct = p;
    modalQty = 1;
    setPhoto(productImg, p.img);
    productImg.alt = p.name;
    productTitle.textContent = p.name;
    productPrice.textContent = money(p.price);
    productDesc.textContent = p.desc;
    updateModalQty();
    productBackdrop.classList.add('show');
    document.body.classList.add('no-scroll');
  }
  function closeProductModal() {
    productBackdrop.classList.remove('show');
    document.body.classList.remove('no-scroll');
  }
  function updateModalQty() {
    productQtyEl.textContent = modalQty;
    productTotalEl.textContent = money(modalProduct ? modalProduct.price * modalQty : 0);
  }

  document.getElementById('product-modal-minus').addEventListener('click', () => {
    if (modalQty > 1) { modalQty--; updateModalQty(); }
  });
  document.getElementById('product-modal-plus').addEventListener('click', () => {
    if (modalQty < 99) { modalQty++; updateModalQty(); }
  });
  productAddBtn.addEventListener('click', () => {
    if (!modalProduct) return;
    addToCart(modalProduct.id, modalQty);
    showToast(`${modalProduct.name} ×${modalQty} added to cart`);
    closeProductModal();
  });
  document.getElementById('product-modal-close').addEventListener('click', closeProductModal);
  productBackdrop.addEventListener('click', (e) => {
    if (e.target === productBackdrop) closeProductModal();
  });

  /* ================= CHECKOUT ================= */
  const checkoutBackdrop = document.getElementById('checkout-backdrop');
  const checkoutView = document.getElementById('checkout-view');
  const confirmationView = document.getElementById('confirmation-view');
  const checkoutForm = document.getElementById('checkout-form');
  const summaryItemsEl = document.getElementById('summary-items');
  const summarySubtotalEl = document.getElementById('summary-subtotal');
  const summaryDeliveryEl = document.getElementById('summary-delivery');
  const summaryTotalEl = document.getElementById('summary-total');
  const deliveryFieldsEl = document.getElementById('delivery-fields');

  function isDelivery() {
    return document.getElementById('fulfillment-delivery').checked;
  }

  function renderSummary() {
    const entries = Object.entries(cart);
    summaryItemsEl.innerHTML = entries.map(([id, qty]) => {
      const p = productById(id);
      if (!p) return '';
      return `<div class="summary-item"><span>${qty} × ${p.name}</span><span>${money(p.price * qty)}</span></div>`;
    }).join('');

    const subtotal = cartSubtotal();
    const delivery = isDelivery() ? DELIVERY_FEE : 0;
    summarySubtotalEl.textContent = money(subtotal);
    summaryDeliveryEl.textContent = delivery > 0 ? money(delivery) : 'Free';
    summaryTotalEl.textContent = money(subtotal + delivery);
  }

  function openCheckout() {
    if (cartCount() === 0) {
      showToast('Your cart is empty');
      return;
    }
    closeCart();
    checkoutView.style.display = 'block';
    confirmationView.style.display = 'none';
    renderSummary();
    checkoutBackdrop.classList.add('show');
    document.body.classList.add('no-scroll');
  }
  function closeCheckout() {
    checkoutBackdrop.classList.remove('show');
    document.body.classList.remove('no-scroll');
  }

  document.getElementById('checkout-btn').addEventListener('click', openCheckout);
  document.getElementById('checkout-close').addEventListener('click', closeCheckout);
  checkoutBackdrop.addEventListener('click', (e) => {
    if (e.target === checkoutBackdrop) closeCheckout();
  });

  document.querySelectorAll('input[name="fulfillment"]').forEach(radio => {
    radio.addEventListener('change', () => {
      deliveryFieldsEl.style.display = isDelivery() ? 'block' : 'none';
      renderSummary();
    });
  });

  /* ---------- Validation ---------- */
  function setError(fieldId, message) {
    const errEl = document.getElementById(`err-${fieldId}`);
    const inputEl = document.getElementById(`cf-${fieldId}`);
    if (errEl) errEl.textContent = message || '';
    if (inputEl) inputEl.classList.toggle('invalid', !!message);
  }

  function validateCheckout() {
    let valid = true;
    const get = (id) => document.getElementById(`cf-${id}`).value.trim();

    // Name
    const name = get('name');
    if (name.length < 2) { setError('name', 'Enter your full name.'); valid = false; }
    else setError('name', '');

    // Email
    const email = get('email');
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) { setError('email', 'Enter a valid email address.'); valid = false; }
    else setError('email', '');

    // Phone
    const phone = get('phone');
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) { setError('phone', 'Enter a valid phone number.'); valid = false; }
    else setError('phone', '');

    // Delivery-only fields
    if (isDelivery()) {
      const address = get('address');
      if (address.length < 4) { setError('address', 'Enter your street address.'); valid = false; }
      else setError('address', '');

      const city = get('city');
      if (city.length < 2) { setError('city', 'Enter your city.'); valid = false; }
      else setError('city', '');

      const zip = get('zip');
      if (zip.length < 3) { setError('zip', 'Enter a valid postal code.'); valid = false; }
      else setError('zip', '');
    } else {
      setError('address', ''); setError('city', ''); setError('zip', '');
    }

    // Card number — 13 to 19 digits (Luhn-free basic length check)
    const cardDigits = get('card').replace(/\D/g, '');
    if (cardDigits.length < 13 || cardDigits.length > 19) {
      setError('card', 'Enter a valid card number.'); valid = false;
    } else setError('card', '');

    // Expiry MM/YY, must not be in the past
    const expiry = get('expiry');
    const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(expiry);
    if (!expiryMatch) {
      setError('expiry', 'Use MM/YY format.'); valid = false;
    } else {
      const month = parseInt(expiryMatch[1], 10);
      const year = 2000 + parseInt(expiryMatch[2], 10);
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      if (month < 1 || month > 12) {
        setError('expiry', 'Enter a valid month.'); valid = false;
      } else if (year < currentYear || (year === currentYear && month < currentMonth)) {
        setError('expiry', 'Card has expired.'); valid = false;
      } else {
        setError('expiry', '');
      }
    }

    // CVC — 3 or 4 digits
    const cvc = get('cvc');
    if (!/^\d{3,4}$/.test(cvc)) {
      setError('cvc', 'Enter a valid CVC.'); valid = false;
    } else setError('cvc', '');

    return valid;
  }

  // Auto-format card number and expiry as the user types
  const cardInput = document.getElementById('cf-card');
  cardInput.addEventListener('input', () => {
    let digits = cardInput.value.replace(/\D/g, '').slice(0, 19);
    cardInput.value = digits.replace(/(.{4})/g, '$1 ').trim();
  });
  const expiryInput = document.getElementById('cf-expiry');
  expiryInput.addEventListener('input', () => {
    let digits = expiryInput.value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) digits = digits.slice(0, 2) + '/' + digits.slice(2);
    expiryInput.value = digits;
  });
  const cvcInput = document.getElementById('cf-cvc');
  cvcInput.addEventListener('input', () => {
    cvcInput.value = cvcInput.value.replace(/\D/g, '').slice(0, 4);
  });
  const phoneInput = document.getElementById('cf-phone');
  phoneInput.addEventListener('blur', () => {
    const digits = phoneInput.value.replace(/\D/g, '');
    if (digits.length === 10) {
      phoneInput.value = `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
    }
  });

  document.getElementById('place-order-btn').addEventListener('click', () => {
    if (!validateCheckout()) {
      showToast('Please fix the highlighted fields');
      const firstInvalid = checkoutForm.querySelector('.invalid');
      if (firstInvalid) firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    placeOrder();
  });

  function placeOrder() {
    const orderNumber = 'MF-' + Math.floor(100000 + Math.random() * 900000);
    const mode = isDelivery() ? 'delivered to your address' : 'ready for pickup at Mill Lane Bakehouse';
    const eta = isDelivery() ? '45–60 minutes' : '20–25 minutes';

    document.getElementById('confirm-text').textContent =
      `Order #${orderNumber} confirmed. It will be ${mode} in about ${eta}. A confirmation has been sent to your email.`;

    checkoutView.style.display = 'none';
    confirmationView.style.display = 'block';

    cart = {};
    updateCartUI();
    checkoutForm.reset();
    deliveryFieldsEl.style.display = 'none';
    ['name','email','phone','address','city','zip','card','expiry','cvc'].forEach(f => setError(f, ''));
  }

  document.getElementById('confirm-close-btn').addEventListener('click', closeCheckout);

  /* ================= Global Escape / scroll lock ================= */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProductModal();
      closeCart();
      closeCheckout();
      hamburger.classList.remove('active');
      mobileNav.classList.remove('open');
      searchForm.classList.remove('open');
    }
  });

  /* ================= Header scroll state ================= */
  const header = document.querySelector('header');
  const topBtn = document.getElementById('top-btn');

  /* ---------- Mobile menu ---------- */
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobile-nav');
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    mobileNav.classList.toggle('open');
  });

  /* ---------- Smooth scroll + active nav link ---------- */
  const navLinks = Array.from(document.querySelectorAll('.nav-link[data-target]'));
  const allScrollLinks = Array.from(document.querySelectorAll('[data-target]'));
  const sections = navLinks
    .map(link => document.getElementById(link.dataset.target))
    .filter(Boolean);

  allScrollLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(link.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      hamburger.classList.remove('active');
      mobileNav.classList.remove('open');
    });
  });

  function updateActiveNav() {
    let current = null;
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= 120) current = sec.id;
    }
    navLinks.forEach(link => link.classList.toggle('active', link.dataset.target === current));
  }

  const onScroll = () => {
    const scrolled = window.scrollY > 10;
    header.classList.toggle('scrolled', scrolled);
    topBtn.classList.toggle('show', window.scrollY > 500);
    updateActiveNav();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.querySelector('.brand').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Search toggle ---------- */
  const searchToggle = document.getElementById('search-toggle');
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');

  searchToggle.addEventListener('click', () => {
    const isOpen = searchForm.classList.toggle('open');
    if (isOpen) searchInput.focus();
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (!q) return;
    highlightMatches(q);
    searchInput.value = '';
  });

  function highlightMatches(query) {
    if (!showingAll) { showingAll = true; renderGrid(); }
    const cards = document.querySelectorAll('.card');
    let found = 0;
    let firstMatch = null;
    cards.forEach(card => {
      const nameEl = card.querySelector('.name');
      if (!nameEl) return;
      const name = nameEl.textContent.toLowerCase();
      const match = name.includes(query.toLowerCase());
      card.style.outline = match ? '2px solid var(--accent)' : 'none';
      card.style.outlineOffset = '4px';
      if (match) {
        found++;
        if (!firstMatch) firstMatch = card;
      }
    });
    if (firstMatch) firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(found ? `Found "${query}" in the menu` : `No items match "${query}"`);
    setTimeout(() => cards.forEach(c => c.style.outline = 'none'), 2200);
  }

  document.getElementById('shop-now').addEventListener('click', () => {
    document.getElementById('menu').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Toast ---------- */
  const toast = document.getElementById('toast');
  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  /* ---------- Newsletter signup ---------- */
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('newsletter-email').value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk) { showToast('Enter a valid email address'); return; }
      showToast(`Subscribed ${email} to the weekly newsletter`);
      newsletterForm.reset();
    });
  }

  /* ---------- Replaceable icons + favicon (images/ folder) ---------- */
  applyAssets(document);
  installFavicon();
});