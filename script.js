/* ================================================================
   FERROMAX – script.js
   Integrado con Supabase + HTML FerroMax completo
   ================================================================ */

'use strict'

// ================================================================
// 1. CONFIGURACIÓN SUPABASE
// ================================================================
let supabase = null

async function initSupabase () {
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm')
    const SUPABASE_URL = 'https://yzmzdoxbfhmabmoupmgp.supabase.co'
    const SUPABASE_KEY = 'sb_publishable_MBsmf9qFj_JBL3-DuCAIPw_SolsCF6l'
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
  } catch (error) {
    console.warn('Supabase no disponible, usando datos locales', error)
    supabase = null
  }
}




// ================================================================
// 2. ESTADO GLOBAL
// ================================================================
let allProducts = []
let allCategories = []
let allReviews = []
let currentCategoryId = null
let cart = JSON.parse(localStorage.getItem('ferromax_cart') || '[]')
let wishlist = JSON.parse(localStorage.getItem('ferromax_wishlist') || '[]')
let selectedStars = 0
let currentSlide = 0
let slideInterval = null
let localAccounts = JSON.parse(localStorage.getItem('ferromax_accounts') || '[]')

if (!Array.isArray(localAccounts) || localAccounts.length === 0) {
  localAccounts = [{
    email: 'rurivera92@gmail.com',
    password: '12345678',
    role: 'admin',
    name: 'Admin',
    last: 'Rivera',
    phone: '+51999999999'
  }]
  localStorage.setItem('ferromax_accounts', JSON.stringify(localAccounts))
}

const LOCAL_CATEGORIES = [
  { id: 1, name: 'Herramientas', icon: 'fas fa-hammer', slug: 'herramientas' },
  { id: 2, name: 'Pinturas', icon: 'fas fa-paint-roller', slug: 'pinturas' },
  { id: 3, name: 'Electricidad', icon: 'fas fa-bolt', slug: 'electricidad' },
  { id: 4, name: 'Plomería', icon: 'fas fa-faucet', slug: 'plomeria' },
  { id: 5, name: 'Seguridad', icon: 'fas fa-shield-alt', slug: 'seguridad' }
]

const LOCAL_PRODUCTS = [
  { id: 1, name: 'Destornillador Phillips', description: 'Destornillador ergonómico para uso diario.', brand: 'Bosch', presentation: '1 unidad', price: 39.90, old_price: 49.90, stock: 18, badge: 'new', category_id: 1, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Destornillador' },
  { id: 2, name: 'Taladro inalámbrico', description: 'Taladro potente con batería de larga duración.', brand: 'Stanley', presentation: '18V', price: 499.00, old_price: 599.00, stock: 7, badge: 'offer', category_id: 1, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Taladro' },
  { id: 3, name: 'Pintura acrílica', description: 'Pintura interior de alta cobertura en acabado mate.', brand: 'Titan', presentation: '1 galón', price: 129.90, stock: 25, badge: 'hot', category_id: 2, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Pintura' },
  { id: 4, name: 'Lámpara LED', description: 'Lámpara LED de bajo consumo y luz blanca cálida.', brand: 'Philips', presentation: '9W', price: 49.90, stock: 32, category_id: 3, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Lámpara' },
  { id: 5, name: 'Cinta aislante', description: 'Cinta aislante de alta resistencia para electricidad.', brand: '3M', presentation: '20m', price: 19.90, stock: 40, category_id: 3, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Cinta' },
  { id: 6, name: 'Llave ajustable', description: 'Llave ajustable de acero inoxidable.', brand: 'Tramontina', presentation: '10"', price: 89.90, stock: 14, category_id: 4, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Llave' },
  { id: 7, name: 'Detector de humo', description: 'Detector de humo con batería de larga duración.', brand: 'Kidde', presentation: '1 unidad', price: 79.90, stock: 22, category_id: 5, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Detector' },
  { id: 8, name: 'Guantes de seguridad', description: 'Guantes resistentes para trabajos pesados.', brand: '3M', presentation: 'Par', price: 29.90, stock: 29, category_id: 5, image_url: 'https://placehold.co/400x300/cccccc/000000?text=Guantes' }
]

const LOCAL_REVIEWS = [
  { id: 1, product_id: 1, author_name: 'Ana', rating: 5, comment: 'Perfecto para uso en casa, muy cómodo.', verified: true, created_at: '2026-04-15' },
  { id: 2, product_id: 2, author_name: 'Carlos', rating: 4, comment: 'Buen desempeño y batería resistente.', verified: true, created_at: '2026-04-10' }
]

function loadLocalSession () {
  const email = localStorage.getItem('ferromax_session') || sessionStorage.getItem('ferromax_session')
  if (!email) return

  const account = localAccounts.find(acc => acc.email === email)
  if (!account) {
    clearLocalSession()
    return
  }

  currentUser = { email: account.email, role: account.role || 'user' }
  renderUserUI(currentUser)
  if (currentUser.role === 'admin') document.getElementById('adminPanel')?.classList.remove('hidden')
}

function saveLocalAccounts () {
  localStorage.setItem('ferromax_accounts', JSON.stringify(localAccounts))
}

function saveLocalSession (email, remember) {
  if (remember) {
    localStorage.setItem('ferromax_session', email)
  } else {
    sessionStorage.setItem('ferromax_session', email)
  }
}

function clearLocalSession () {
  localStorage.removeItem('ferromax_session')
  sessionStorage.removeItem('ferromax_session')
}

// ================================================================
// 3. INICIO
// ================================================================
document.addEventListener('DOMContentLoaded', async () => {
  await initSupabase()
  await initAuth()
  setupScrollEvents()
  setupHero()
  setupPasswordStrength()
  renderCartBadge()
  startCountdown()
  renderBrands()
  initStarPicker()

  // Cargar datos de Supabase
  await loadCategories()
  await loadProducts()
  await loadReviews()
})

// ================================================================
// 4. SUPABASE - CARGAR CATEGORIAS
// ================================================================
async function loadCategories () {
  if (!supabase) {
    allCategories = LOCAL_CATEGORIES
    renderCategoryNav(allCategories)
    renderCategoryGrid(allCategories)
    return
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    console.error('Error cargando categorias:', error)
    allCategories = LOCAL_CATEGORIES
    renderCategoryNav(allCategories)
    renderCategoryGrid(allCategories)
    return
  }

  allCategories = data || LOCAL_CATEGORIES
  renderCategoryNav(allCategories)
  renderCategoryGrid(allCategories)
}

function renderCategoryNav (categories) {
  const list = document.getElementById('categories-list')
  if (!list) return

  list.innerHTML = ''

  const allItem = document.createElement('li')
  allItem.className = 'cat-nav-item active'
  allItem.textContent = 'Todas'
  allItem.addEventListener('click', () => {
    setActiveCatNav(allItem)
    currentCategoryId = null
    renderProducts()
  })
  list.appendChild(allItem)

  categories.forEach(cat => {
    const li = document.createElement('li')
    li.className = 'cat-nav-item'
    li.innerHTML = `<i class="${cat.icon || 'fas fa-tag'}"></i> ${cat.name}`
    li.addEventListener('click', () => {
      setActiveCatNav(li)
      currentCategoryId = cat.id
      renderProducts()
      document.querySelector('#productos')?.scrollIntoView({ behavior: 'smooth' })
    })
    list.appendChild(li)
  })
}

function setActiveCatNav (el) {
  document.querySelectorAll('.cat-nav-item').forEach(i => i.classList.remove('active'))
  el.classList.add('active')
}

function renderCategoryGrid (categories) {
  const grid = document.getElementById('categoriesGrid') || document.querySelector('.categories-grid')
  if (!grid) return

  grid.innerHTML = ''

  categories.forEach(cat => {
    const a = document.createElement('a')
    a.className = 'cat-card'
    a.href = '#'
    a.dataset.catId = cat.id
    a.innerHTML = `
      <div class="cat-card__icon"><i class="${cat.icon || 'fas fa-tag'}"></i></div>
      <span>${cat.name}</span>
      <small>Cargando...</small>
    `
    a.addEventListener('click', e => {
      e.preventDefault()
      currentCategoryId = cat.id
      renderProducts()
      document.querySelector('#productos')?.scrollIntoView({ behavior: 'smooth' })
    })
    grid.appendChild(a)
  })

  updateCategoryCounts()

  const more = document.createElement('a')
  more.className = 'cat-card cat-card--more'
  more.href = '#'
  more.innerHTML = `
    <div class="cat-card__icon"><i class="fas fa-ellipsis-h"></i></div>
    <span>Ver todas</span>
    <small>Todos los productos</small>
  `
  more.addEventListener('click', e => {
    e.preventDefault()
    currentCategoryId = null
    renderProducts()
    document.querySelector('#productos')?.scrollIntoView({ behavior: 'smooth' })
  })
  grid.appendChild(more)
}

async function updateCategoryCounts () {
  let data = null

  if (supabase) {
    const result = await supabase
      .from('products')
      .select('category_id')
      .eq('is_active', true)
    data = result.data
  } else {
    data = allProducts
  }

  if (!data) return

  const counts = {}
  data.forEach(p => {
    counts[p.category_id] = (counts[p.category_id] || 0) + 1
  })

  document.querySelectorAll('.cat-card[data-cat-id]').forEach(card => {
    const id = parseInt(card.dataset.catId)
    const small = card.querySelector('small')
    if (small) small.textContent = `${counts[id] || 0} producto(s)`
  })
}

// ================================================================
// 5. SUPABASE - CARGAR PRODUCTOS
// ================================================================
async function loadProducts () {
  const grid = document.getElementById('productsGrid') || document.getElementById('products-container')
  if (grid) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--gray-400)">
        <i class="fas fa-spinner fa-spin" style="font-size:32px"></i>
        <p style="margin-top:12px">Cargando productos...</p>
      </div>
    `
  }

  if (!supabase) {
    allProducts = LOCAL_PRODUCTS
    renderProducts()
    return
  }

  const { data, error } = await supabase
    .from('products')
    .select('*, categories(name, icon, slug)')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error cargando productos:', error)
    allProducts = LOCAL_PRODUCTS
    renderProducts()
    return
  }

  allProducts = data || LOCAL_PRODUCTS
  renderProducts()
}

// ================================================================
// 6. SUPABASE - CARGAR RESEÑAS
// ================================================================
async function loadReviews () {
  if (!supabase) {
    allReviews = LOCAL_REVIEWS
    renderReviews()
    return
  }

  const { data, error } = await supabase
    .from('reviews')
    .select(`
      *,
      products(name)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error cargando reseñas:', error)
    allReviews = LOCAL_REVIEWS
    renderReviews()
    return
  }

  allReviews = data || LOCAL_REVIEWS
  renderReviews()
}

// ================================================================
// 7. RENDERIZAR PRODUCTOS
// ================================================================
function renderProducts () {
  const grid = document.getElementById('productsGrid') || document.getElementById('products-container')
  const countEl = document.getElementById('results-count') || document.getElementById('resultsCount')
  const searchEl = document.getElementById('searchInput') || document.getElementById('search-input')
  const searchText = searchEl?.value?.toLowerCase() || ''

  let filtered = allProducts.filter(p => {
    const matchCat = currentCategoryId ? p.category_id === currentCategoryId : true
    const matchSearch = !searchText ||
      p.name.toLowerCase().includes(searchText) ||
      (p.description && p.description.toLowerCase().includes(searchText)) ||
      (p.brand && p.brand.toLowerCase().includes(searchText)) ||
      (p.sku && p.sku.toLowerCase().includes(searchText))
    return matchCat && matchSearch
  })

  if (countEl) countEl.textContent = `${filtered.length} producto(s) encontrados`

  if (!grid) return

  if (filtered.length === 0) {
    grid.innerHTML = `
      <p style="grid-column:1/-1;text-align:center;padding:60px;color:var(--gray-400)">
        <i class="fas fa-search" style="font-size:48px;display:block;margin-bottom:16px"></i>
        No se encontraron productos.
      </p>
    `
    return
  }

  grid.innerHTML = ''

  filtered.forEach(p => {
    const card = document.createElement('div')
    card.className = 'product-card'

    const badge = p.badge || null
    const catName = p.categories?.name || allCategories.find(c => c.id === p.category_id)?.name || ''
    const oldPrice = p.old_price ? `<span class="product-card__price-old">S/ ${parseFloat(p.old_price).toFixed(2)}</span>` : ''
    const discount = p.old_price ? `<span class="product-card__price-disc">-${Math.round((1 - p.price / p.old_price) * 100)}%</span>` : ''
    const stockMsg = p.stock <= 5
      ? '<span style="color:#ef4444;font-size:11px;font-weight:700;margin-top:4px;display:block">Ultimas unidades!</span>'
      : `<span style="font-size:12px;color:var(--gray-400)">Stock: ${p.stock}</span>`

    const productReviews = allReviews.filter(r => r.product_id === p.id && r.verified === true)
    const avgRating = productReviews.length
      ? (productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length).toFixed(1)
      : '5.0'

    card.innerHTML = `
      ${badge ? `<span class="product-card__badge badge--${badge}">${badgeLabel(badge)}</span>` : ''}
      <button class="product-card__wish ${wishlist.includes(p.id) ? 'active' : ''}" onclick="toggleWish(this,${p.id})" aria-label="Favorito">
        <i class="${wishlist.includes(p.id) ? 'fas' : 'far'} fa-heart"></i>
      </button>
      <div class="product-card__img-wrap">
        <img
          class="product-card__img"
          src="${p.image_url || 'https://placehold.co/400x300/cccccc/999999?text=Sin+Imagen'}"
          alt="${p.name}"
          loading="lazy"
          onerror="this.src='https://placehold.co/400x300/cccccc/999999?text=Sin+Imagen'"
          onclick="openProduct(${p.id})"
        />
      </div>
      <div class="product-card__body">
        <span class="product-card__cat">${catName}</span>
        <div class="product-card__name">${p.name}</div>
        <div class="product-card__brand">${p.brand || ''} ${p.presentation ? '· ' + p.presentation : ''}</div>
        <div class="product-card__stars">★★★★★ <span>(${productReviews.length}) · ${avgRating}</span></div>
        <div class="product-card__price">
          <span class="product-card__price-current">S/ ${parseFloat(p.price).toFixed(2)}</span>
          ${oldPrice}${discount}
        </div>
        ${stockMsg}
      </div>
      <div class="product-card__footer">
        <button class="btn-add" onclick="addToCart(${p.id})">
          <i class="fas fa-cart-plus"></i> Agregar
        </button>
        <button class="btn-quick" onclick="openProduct(${p.id})" title="Vista rapida">
          <i class="fas fa-eye"></i>
        </button>
      </div>
    `
    grid.appendChild(card)
  })
}

// ================================================================
// 8. FILTROS (tabs)
// ================================================================
function filterTab (btn, filter) {
  document.querySelectorAll('.prod-tab').forEach(b => b.classList.remove('active'))
  btn.classList.add('active')

  if (filter === 'all') {
    currentCategoryId = null
  } else {
    const cat = allCategories.find(c =>
      c.slug?.includes(filter) || c.name.toLowerCase().includes(filter)
    )
    currentCategoryId = cat ? cat.id : null
  }
  renderProducts()
}

// ================================================================
// 9. BUSQUEDA
// ================================================================
function bindSearchInputs () {
  ;[document.getElementById('searchInput'), document.getElementById('search-input')].forEach(el => {
    if (el) el.addEventListener('input', renderProducts)
  })
}

bindSearchInputs()

function handleSearch () {
  renderProducts()
  document.querySelector('#productos')?.scrollIntoView({ behavior: 'smooth' })
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const active = document.activeElement
    if (active?.id === 'searchInput' || active?.id === 'search-input') handleSearch()
  }
})

// ================================================================
// 10. VISTA RAPIDA DE PRODUCTO
// ================================================================
function openProduct (id) {
  const p = allProducts.find(x => x.id === id)
  if (!p) return

  const content = document.getElementById('modalProductContent')
  if (!content) return

  const productReviews = allReviews.filter(r => r.product_id === p.id && r.verified === true)
  const avgRating = productReviews.length
    ? (productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length).toFixed(1)
    : '5.0'

  const catName = p.categories?.name || allCategories.find(c => c.id === p.category_id)?.name || ''

  content.innerHTML = `
    <div class="pmod">
      <img class="pmod__img"
        src="${p.image_url || 'https://placehold.co/400/cccccc/999999?text=Sin+Imagen'}"
        alt="${p.name}"
        onerror="this.src='https://placehold.co/400/cccccc/999999?text=Sin+Imagen'"
      />
      <div>
        <div class="pmod__cat">${catName}</div>
        <div class="pmod__name">${p.name}</div>
        ${p.sku ? `<div style="font-size:12px;color:var(--gray-400);margin-bottom:8px">SKU: ${p.sku}</div>` : ''}
        <div class="pmod__stars">★★★★★ <span style="font-size:13px;color:var(--gray-400)">(${productReviews.length}) · ${avgRating}</span></div>
        <div class="pmod__price">
          S/ ${parseFloat(p.price).toFixed(2)}
          ${p.old_price ? `<span>S/ ${parseFloat(p.old_price).toFixed(2)}</span>` : ''}
        </div>
        <p class="pmod__desc">${p.description || 'Sin descripcion disponible.'}</p>
        <div style="font-size:13px;color:var(--gray-600);margin-bottom:16px">
          ${p.brand ? `<strong>Marca:</strong> ${p.brand}&nbsp;&nbsp;` : ''}
          ${p.presentation ? `<strong>Presentacion:</strong> ${p.presentation}` : ''}
        </div>
        <div class="pmod__qty">
          <label>Cantidad:</label>
          <div class="qty-control">
            <button onclick="changeQty(-1,'pmodQty')">−</button>
            <input type="number" id="pmodQty" value="1" min="1" max="${p.stock || 99}"/>
            <button onclick="changeQty(1,'pmodQty')">+</button>
          </div>
          <small style="color:var(--gray-400);margin-left:8px">Stock: ${p.stock}</small>
        </div>
        <div class="pmod__btns">
          <button class="btn btn--primary" onclick="addToCartQty(${p.id},'pmodQty')">
            <i class="fas fa-cart-plus"></i> Agregar al carrito
          </button>
          <button class="btn btn--outline" style="color:var(--dark);border-color:var(--gray-300)" onclick="closeModal('modalProduct')">
            Seguir comprando
          </button>
        </div>
      </div>
    </div>
  `
  openModal('modalProduct')
}

function changeQty (delta, inputId) {
  const inp = document.getElementById(inputId)
  if (!inp) return
  let val = parseInt(inp.value) + delta
  val = Math.max(1, Math.min(parseInt(inp.max) || 99, val))
  inp.value = val
}

function addToCartQty (id, inputId) {
  const qty = parseInt(document.getElementById(inputId)?.value) || 1
  for (let i = 0; i < qty; i++) addToCartInternal(id)
  renderCartBadge()
  showToast(`${qty} producto(s) agregado(s) al carrito`, 'success')
  closeModal('modalProduct')
}

// ================================================================
// 11. CARRITO
// ================================================================
function addToCart (id) {
  addToCartInternal(id)
  renderCartBadge()
  animateCartCount()
  const p = allProducts.find(x => x.id === id)
  if (p) showToast(`"${p.name}" agregado al carrito`, 'success')
}

function addToCartInternal (id) {
  const p = allProducts.find(x => x.id === id)
  if (!p) return

  const existing = cart.find(c => c.id === id)
  if (existing) {
    existing.qty++
  } else {
    cart.push({
      id: p.id,
      name: p.name,
      brand: p.brand || '',
      price: parseFloat(p.price),
      img: p.image_url || '',
      qty: 1
    })
  }
  saveCart()
}

function removeFromCart (id) {
  cart = cart.filter(c => c.id !== id)
  saveCart()
  renderCartBadge()
  renderCartItems()
}

function updateQtyCart (id, delta) {
  const item = cart.find(c => c.id === id)
  if (!item) return
  item.qty += delta
  if (item.qty <= 0) {
    removeFromCart(id)
    return
  }
  saveCart()
  renderCartBadge()
  renderCartItems()
}

function clearCart () {
  cart = []
  saveCart()
  renderCartBadge()
  renderCartItems()
  showToast('Carrito vaciado')
}

function saveCart () {
  localStorage.setItem('ferromax_cart', JSON.stringify(cart))
}

function renderCartBadge () {
  const total = cart.reduce((s, c) => s + c.qty, 0)
  ;[document.getElementById('cartCount'), document.getElementById('cart-count')].forEach(el => {
    if (el) el.textContent = total
  })
}

function renderCartItems () {
  const container = document.getElementById('cartItems') || document.getElementById('cart-items')
  const foot = document.getElementById('cartFoot')
  const totalEl = document.getElementById('cartTotal') || document.getElementById('cart-total')
  if (!container) return

  if (cart.length === 0) {
    container.innerHTML = '<div class="cart-empty"><i class="fas fa-box-open"></i><p>Tu carrito esta vacio</p></div>'
    if (foot) foot.style.display = 'none'
    if (totalEl) totalEl.textContent = 'S/ 0.00'
    return
  }

  if (foot) foot.style.display = 'block'

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img class="cart-item__img"
        src="${item.img || 'https://placehold.co/68/cccccc/999999?text=P'}"
        alt="${item.name}"
        onerror="this.src='https://placehold.co/68/cccccc/999999?text=P'"
      />
      <div class="cart-item__info">
        <div class="cart-item__name">${item.name}</div>
        <div class="cart-item__brand">${item.brand}</div>
        <div class="cart-item__price">S/ ${(item.price * item.qty).toFixed(2)}</div>
        <div class="cart-item__qty">
          <button onclick="updateQtyCart(${item.id},-1)">−</button>
          <span>${item.qty}</span>
          <button onclick="updateQtyCart(${item.id},1)">+</button>
        </div>
      </div>
      <button class="cart-item__remove" onclick="removeFromCart(${item.id})" title="Eliminar">
        <i class="fas fa-trash-alt"></i>
      </button>
    </div>
  `).join('')

  if (totalEl) {
    const total = cart.reduce((s, c) => s + c.price * c.qty, 0)
    totalEl.textContent = `S/ ${total.toFixed(2)}`
  }
}

function openCart () {
  const sidebar = document.getElementById('cartSidebar') || document.getElementById('cart-panel')
  const overlay = document.getElementById('cartOverlay')
  if (sidebar) {
    sidebar.classList.add('open')
    sidebar.classList.remove('hidden')
  }
  if (overlay) overlay.classList.add('open')
  renderCartItems()
  document.body.style.overflow = 'hidden'
}

function closeCart () {
  const sidebar = document.getElementById('cartSidebar') || document.getElementById('cart-panel')
  const overlay = document.getElementById('cartOverlay')
  if (sidebar) {
    sidebar.classList.remove('open')
    sidebar.classList.add('hidden')
  }
  if (overlay) overlay.classList.remove('open')
  document.body.style.overflow = ''
}

async function checkout () {
  if (cart.length === 0) return

  const total = cart.reduce((s, c) => s + c.price * c.qty, 0)

  if (!supabase) {
    clearCart()
    closeCart()
    showToast(`Compra simulada. Total: S/ ${total.toFixed(2)}`, 'success')
    return
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert([{
      total,
      status: 'pending'
    }])
    .select()
    .single()

  if (orderError) {
    showToast('Error al procesar el pedido.', 'error')
    console.error(orderError)
    return
  }

  const items = cart.map(item => ({
    order_id: order.id,
    product_id: item.id,
    quantity: item.qty,
    unit_price: item.price
  }))

  const { error: itemsError } = await supabase.from('order_items').insert(items)

  if (itemsError) {
    console.error(itemsError)
    showToast('Pedido creado, pero hubo un error con los productos.', 'error')
    return
  }

  showToast(`Pedido #${order.id} creado. Total: S/ ${total.toFixed(2)}`, 'success')
  clearCart()
  closeCart()
}

function animateCartCount () {
  ;[document.getElementById('cartCount'), document.getElementById('cart-count')].forEach(el => {
    if (!el) return
    el.style.transform = 'scale(1.6)'
    el.style.background = '#fbbf24'
    setTimeout(() => {
      el.style.transform = ''
      el.style.background = ''
    }, 350)
  })
}

// ================================================================
// 12. RESEÑAS
// ================================================================
function renderReviews () {
  const grid = document.getElementById('reviewsGrid')
  if (!grid) return

  const approvedReviews = allReviews.filter(r => r.verified === true)

  if (approvedReviews.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:50px;color:var(--gray-400)">
        <i class="fas fa-comments" style="font-size:42px;display:block;margin-bottom:12px"></i>
        Aun no hay reseñas aprobadas.
      </div>
    `
    return
  }

  grid.innerHTML = approvedReviews.map(r => {
    const initials = (r.author_name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2)
    const productName = r.products?.name || 'Producto no especificado'
    const date = formatDate(r.created_at)

    return `
      <div class="review-card">
        <div class="review-card__head">
          <div class="review-card__avatar">${initials}</div>
          <div>
            <div class="review-card__name">${r.author_name || 'Usuario'}</div>
            <div class="review-card__date">${date}</div>
          </div>
        </div>
        <div class="review-card__stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
        <div class="review-card__product"><i class="fas fa-tag"></i> ${productName}</div>
        <div class="review-card__text">${r.comment || ''}</div>
        <div class="review-card__verified">
          <i class="fas fa-check-circle"></i> Compra verificada
        </div>
      </div>
    `
  }).join('')
}

async function submitReview () {
  const name = document.getElementById('rfName')?.value.trim()
  const product = document.getElementById('rfProduct')?.value.trim()
  const comment = document.getElementById('rfComment')?.value.trim()

  if (!name || !product || !comment || selectedStars === 0) {
    showToast('Por favor completa todos los campos y selecciona una puntuacion.', 'error')
    return
  }

  const prod = allProducts.find(p =>
    p.name.toLowerCase().includes(product.toLowerCase())
  )

  const reviewPayload = {
    product_id: prod?.id || null,
    author_name: name,
    rating: selectedStars,
    comment,
    verified: false
  }

  let data = null

  if (!supabase) {
    data = {
      ...reviewPayload,
      id: Date.now(),
      products: prod ? { name: prod.name } : null,
      created_at: new Date().toISOString()
    }
    allReviews.unshift(data)
  } else {
    const result = await supabase
      .from('reviews')
      .insert([reviewPayload])
      .select(`
        *,
        products(name)
      `)
      .single()

    if (result.error) {
      showToast('Error al enviar la reseña.', 'error')
      console.error(result.error)
      return
    }

    data = result.data
    if (data) {
      allReviews.unshift(data)
    }
  }

  // Mostrar visualmente como pendiente
  const grid = document.getElementById('reviewsGrid')
  if (grid) {
    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2)
    const card = document.createElement('div')
    card.className = 'review-card'
    card.innerHTML = `
      <div class="review-card__head">
        <div class="review-card__avatar" style="background:var(--secondary)">${initials}</div>
        <div>
          <div class="review-card__name">${name}</div>
          <div class="review-card__date">Hoy</div>
        </div>
      </div>
      <div class="review-card__stars">${'★'.repeat(selectedStars)}${'☆'.repeat(5 - selectedStars)}</div>
      <div class="review-card__product"><i class="fas fa-tag"></i> ${prod?.name || product}</div>
      <div class="review-card__text">${comment}</div>
      <div class="review-card__verified" style="color:var(--accent)">
        <i class="fas fa-clock"></i> Pendiente de verificacion
      </div>
    `
    grid.prepend(card)
  }

  // Limpiar form
  document.getElementById('rfName').value = ''
  document.getElementById('rfProduct').value = ''
  document.getElementById('rfComment').value = ''
  setStars(0)

  renderProducts()

  showToast('Gracias por tu reseña. Sera revisada pronto.', 'success')
}

// ================================================================
// 13. STAR PICKER
// ================================================================
function initStarPicker () {
  const stars = document.querySelectorAll('#starPicker span')
  if (!stars.length) return

  stars.forEach((s, i) => {
    s.addEventListener('mouseover', () => {
      stars.forEach((x, j) => x.classList.toggle('filled', j <= i))
    })

    s.addEventListener('mouseout', () => setStars(selectedStars))

    s.addEventListener('click', () => setStars(i + 1))
  })
}

function setStars (n) {
  selectedStars = n
  document.querySelectorAll('#starPicker span').forEach((s, i) => {
    s.classList.toggle('filled', i < n)
  })
}

// ================================================================
// 14. HERO SLIDER
// ================================================================
function setupHero () {
  const slides = document.querySelectorAll('.hero__slide')
  const dotsContainer = document.getElementById('heroDots')
  if (!slides.length || !dotsContainer) return

  dotsContainer.innerHTML = ''

  slides.forEach((_, i) => {
    const dot = document.createElement('button')
    dot.className = 'hero__dot' + (i === 0 ? ' active' : '')
    dot.setAttribute('aria-label', `Slide ${i + 1}`)
    dot.onclick = () => goToSlide(i)
    dotsContainer.appendChild(dot)
  })

  startSlider()
}

function startSlider () {
  clearInterval(slideInterval)
  slideInterval = setInterval(nextSlide, 5500)
}

function goToSlide (n) {
  const slides = document.querySelectorAll('.hero__slide')
  const dots = document.querySelectorAll('.hero__dot')
  const count = slides.length

  slides[currentSlide]?.classList.remove('active')
  dots[currentSlide]?.classList.remove('active')

  currentSlide = (n + count) % count

  slides[currentSlide]?.classList.add('active')
  dots[currentSlide]?.classList.add('active')

  startSlider()
}

function nextSlide () { goToSlide(currentSlide + 1) }
function prevSlide () { goToSlide(currentSlide - 1) }

// ================================================================
// 15. COUNTDOWN
// ================================================================
function startCountdown () {
  const target = new Date()
  target.setDate(target.getDate() + 3)
  target.setHours(23, 59, 59, 0)

  function tick () {
    const diff = target - new Date()
    if (diff <= 0) {
      clearInterval(t)
      return
    }

    const set = (id, v) => {
      const el = document.getElementById(id)
      if (el) el.textContent = String(v).padStart(2, '0')
    }

    set('cdDays', Math.floor(diff / 86400000))
    set('cdHours', Math.floor((diff % 86400000) / 3600000))
    set('cdMins', Math.floor((diff % 3600000) / 60000))
    set('cdSecs', Math.floor((diff % 60000) / 1000))
  }

  tick()
  const t = setInterval(tick, 1000)
}

// ================================================================
// 16. MARCAS
// ================================================================
function renderBrands () {
  const BRANDS = [
    'Bosch', 'Stanley', 'Dewalt', '3M', 'Tekno', 'Anypsa',
    'Schneider', 'Pavco', 'INDECO', 'Nicoll', 'Tramontina',
    'Makita', 'Hilti', 'Fischer', 'Yale', 'Lincoln Electric'
  ]

  const inner = document.getElementById('brandsInner')
  if (!inner) return

  inner.innerHTML = [...BRANDS, ...BRANDS]
    .map(b => `<div class="brand-logo">${b}</div>`)
    .join('')
}

// ================================================================
// 17. MODALES
// ================================================================
function openModal (id) {
  const el = document.getElementById(id)
  if (el) {
    el.classList.add('open')
    document.body.style.overflow = 'hidden'
  }
}

function closeModal (id) {
  const el = document.getElementById(id)
  if (el) {
    el.classList.remove('open')
    document.body.style.overflow = ''
  }
}

function closeModalOutside (e, id) {
  if (e.target === e.currentTarget) closeModal(id)
}

function switchTab (btn, panelId) {
  const modal = btn.closest('.modal')
  modal.querySelectorAll('.modal__tab').forEach(t => t.classList.remove('active'))
  modal.querySelectorAll('.modal__panel').forEach(p => p.classList.remove('active'))
  btn.classList.add('active')
  document.getElementById(panelId)?.classList.add('active')
}

function switchTabByName (panelId) {
  const panel = document.getElementById(panelId)
  if (!panel) return

  const modal = panel.closest('.modal')
  modal.querySelectorAll('.modal__tab').forEach(t => t.classList.remove('active'))
  modal.querySelectorAll('.modal__panel').forEach(p => p.classList.remove('active'))

  panel.classList.add('active')

  const idx = panelId.includes('Login') ? 0 : 1
  modal.querySelectorAll('.modal__tab')[idx]?.classList.add('active')
}

// ================================================================
// 18. AUTH (VISUAL DEMO)
// ================================================================
// ================================================================


let currentUser = null

async function initAuth () {
  if (!supabase) {
    loadLocalSession()
    return
  }

  try {
    const { data } = await supabase.auth.getUser()
    currentUser = data.user

    if (currentUser) {
      renderUserUI(currentUser)
      await checkIfAdmin(currentUser)
    }
  } catch (error) {
    console.warn('Error initAuth Supabase:', error)
    loadLocalSession()
  }
}

// ================================================================
// LOGIN
// ================================================================
async function doLogin () {
  const email = document.getElementById('loginEmail')?.value.trim()
  const pass = document.getElementById('loginPass')?.value

  if (!email || !pass) {
    showToast('Completa los campos', 'error')
    return
  }

  if (!supabase) {
    const account = localAccounts.find(acc => acc.email === email)
    if (!account || account.password !== pass) {
      showToast('Usuario o contraseña incorrectos', 'error')
      return
    }

    currentUser = { email: account.email, role: account.role || 'user' }
    saveLocalSession(email, document.getElementById('rememberMe')?.checked === true)
    renderUserUI(currentUser)
    if (currentUser.role === 'admin') document.getElementById('adminPanel')?.classList.remove('hidden')
    showToast('Login correcto', 'success')
    closeModal('modalLogin')
    return
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: pass
  })

  if (error) {
    const msg = /confirm/i.test(error.message)
      ? 'Tu correo no está confirmado. Revisa tu email y confirma tu cuenta.'
      : error.message

    showToast(msg, 'error')
    return
  }

  currentUser = data.user
  renderUserUI(currentUser)
  await checkIfAdmin(currentUser)
  await ensureProfile(currentUser)

  showToast('Login correcto', 'success')
  closeModal('modalLogin')
}

// ================================================================
// REGISTER
// ================================================================
let isRegistering = false

async function doRegister () {
  if (isRegistering) return
  isRegistering = true

  const email = document.getElementById('regEmail')?.value.trim()
  const pass = document.getElementById('regPass')?.value
  const name = document.getElementById('regName')?.value.trim()
  const last = document.getElementById('regLast')?.value.trim()
  const phone = document.getElementById('regPhone')?.value.trim()
  const accept = document.getElementById('acceptTerms')?.checked

  if (!email || !pass || !name || !last || !phone || !accept) {
    showToast('Completa todos los campos y acepta los términos', 'error')
    isRegistering = false
    return
  }

  if (!supabase) {
    if (localAccounts.some(acc => acc.email === email)) {
      showToast('Este correo ya está registrado', 'error')
      isRegistering = false
      return
    }

    localAccounts.push({ email, password: pass, role: 'user', name, last, phone })
    saveLocalAccounts()
    showToast('Cuenta creada localmente. Inicia sesión ahora.', 'success')
    isRegistering = false
    switchTabByName('tabLoginForm')
    return
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password: pass
  })

  if (error) {
    showToast(error.message, 'error')
    isRegistering = false
    return
  }

  showToast('Cuenta creada. Revisa tu correo para confirmar tu cuenta.', 'success')
  isRegistering = false
}

// ================================================================
// LOGOUT
// ================================================================
async function logout () {
  if (!supabase) {
    clearLocalSession()
    currentUser = null
    location.reload()
    return
  }

  await supabase.auth.signOut()
  clearLocalSession()
  currentUser = null
  location.reload()
}

// ================================================================
// UI USUARIO
// ================================================================
function renderUserUI (user) {
  const btn = document.getElementById('btnLogin')

  if (!btn) return

  btn.innerHTML = `
    <i class="fas fa-user-check"></i>
    <span>${user.email}</span>
  `
  btn.onclick = logout
  btn.title = 'Cerrar sesión'
}

// ================================================================
// ADMIN
// ================================================================
async function checkIfAdmin (user) {
  if (!supabase) return

  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (data?.role === 'admin') {
    document.getElementById('adminPanel')?.classList.remove('hidden')
  }
}

// ================================================================
// CREAR PERFIL AUTOMÁTICO
// ================================================================
async function ensureProfile (user) {
  if (!supabase) return

  const { data } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .single()

  if (!data) {
    await supabase.from('profiles').insert([{
      id: user.id,
      role: 'user'
    }])
  }
}
// ================================================================
// 19. SCROLL
// ================================================================
function setupScrollEvents () {
  const header = document.getElementById('header')
  const backTop = document.getElementById('backTop')

  window.addEventListener('scroll', () => {
    const s = window.scrollY > 80
    if (header) header.classList.toggle('scrolled', s)
    if (backTop) backTop.classList.toggle('visible', s)
  })
}

function scrollToTop () {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function toggleMenu () {
  const nav = document.getElementById('mainNav')
  if (nav) nav.classList.toggle('open')
}

// ================================================================
// 20. TOAST
// ================================================================
let toastTimer

function showToast (msg, type = '') {
  const t = document.getElementById('toast')
  if (!t) return

  clearTimeout(toastTimer)
  t.textContent = msg
  t.className = 'toast show' + (type ? ' toast--' + type : '')
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200)
}

// ================================================================
// 21. WISHLIST
// ================================================================
function toggleWish (btn, id) {
  const index = wishlist.indexOf(id)

  if (index >= 0) {
    wishlist.splice(index, 1)
    btn.classList.remove('active')
    btn.innerHTML = '<i class="far fa-heart"></i>'
    showToast('Quitado de favoritos')
  } else {
    wishlist.push(id)
    btn.classList.add('active')
    btn.innerHTML = '<i class="fas fa-heart"></i>'
    showToast('Agregado a favoritos')
  }

  localStorage.setItem('ferromax_wishlist', JSON.stringify(wishlist))
}

// ================================================================
// 22. HELPERS
// ================================================================
function badgeLabel (b) {
  return {
    offer: 'Oferta',
    new: 'Nuevo',
    hot: 'Popular'
  }[b] || b
}

function formatDate (dateStr) {
  if (!dateStr) return 'Sin fecha'

  const date = new Date(dateStr)
  return date.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

// ================================================================
// 23. ESC KEY
// ================================================================
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return

  ;['modalLogin', 'modalProduct'].forEach(id => {
    if (document.getElementById(id)?.classList.contains('open')) closeModal(id)
  })

  const sidebar = document.getElementById('cartSidebar') || document.getElementById('cart-panel')
  if (sidebar?.classList.contains('open')) closeCart()
})

// ================================================================
// 24. FUNCIONES ADICIONALES
// ================================================================
function togglePass(inputId) {
  const input = document.getElementById(inputId)
  const btn = input.nextElementSibling
  if (input.type === 'password') {
    input.type = 'text'
    btn.innerHTML = '<i class="fas fa-eye-slash"></i>'
  } else {
    input.type = 'password'
    btn.innerHTML = '<i class="fas fa-eye"></i>'
  }
}

function setupPasswordStrength() {
  // Implementación básica para fuerza de contraseña (opcional)
  // Puedes agregar lógica aquí si es necesario
}

// ================================================================
// 25. EXPONER FUNCIONES GLOBALES PARA ONCLICK HANDLERS
// ================================================================
window.filterTab = filterTab
window.handleSearch = handleSearch
window.openModal = openModal
window.closeModal = closeModal
window.closeModalOutside = closeModalOutside
window.openCart = openCart
window.closeCart = closeCart
window.checkout = checkout
window.toggleMenu = toggleMenu
window.prevSlide = prevSlide
window.nextSlide = nextSlide
window.goToSlide = goToSlide
window.setStars = setStars
window.submitReview = submitReview
window.scrollToTop = scrollToTop
window.openProduct = openProduct
window.addToCart = addToCart
window.addToCartQty = addToCartQty
window.changeQty = changeQty
window.removeFromCart = removeFromCart
window.updateQtyCart = updateQtyCart
window.clearCart = clearCart
window.toggleWish = toggleWish
window.switchTab = switchTab
window.switchTabByName = switchTabByName
window.doLogin = doLogin
window.doRegister = doRegister
window.togglePass = togglePass