import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8010'

type Page =
  | 'Home' | 'Search' | 'Categories' | 'Wishlist' | 'Cart'
  | 'Checkout' | 'Orders' | 'Account' | 'Login' | 'EditProfile'
  | 'Addresses' | 'Wallet' | 'Payments' | 'Rewards' | 'Referral'
  | 'Notifications' | 'Support' | 'Training' | 'Security'
  | 'Settings' | 'Language' | 'Privacy' | 'Appearance'
  | 'LocationSettings' | 'AppPermissions' | 'Storage' | 'Policies'
  | 'PhotoManager' | 'AvatarSelection'

const categories = [
  { name: 'Grocery', icon: '🥦' },
  { name: 'Food', icon: '🍔' },
  { name: 'Fashion', icon: '👕' },
  { name: 'Electronics', icon: '📱' },
  { name: 'Beauty', icon: '💄' },
  { name: 'Pharmacy', icon: '💊' },
  { name: 'Home', icon: '🏠' },
]


// Keep each customer's saved data separate from guest data.
const customerStorageKey = (name: string): string => {
  const customerId = localStorage.getItem('xz_customer_active_id');
  return customerId
    ? `xz_customer_${customerId}_${name}`
    : `xz_guest_${name}`;
};

/* XZ LIVE CATALOG SAFETY PATCH */
const products = [
  { id: 1, name: 'Fresh Tomatoes', category: 'Grocery', price: 30, unit: '500 g', icon: '🍅' , status: 'coming_soon' },
  { id: 2, name: 'Farm Fresh Milk', category: 'Grocery', price: 32, unit: '500 ml', icon: '🥛' , status: 'coming_soon' },
  { id: 3, name: 'Classic Burger', category: 'Food', price: 99, unit: '1 piece', icon: '🍔' , status: 'coming_soon' },
  { id: 4, name: 'Wireless Earbuds', category: 'Electronics', price: 599, unit: '1 unit', icon: '🎧' , status: 'coming_soon' },
  { id: 5, name: 'Cotton T-Shirt', category: 'Fashion', price: 299, unit: '1 piece', icon: '👕' , status: 'coming_soon' },
  { id: 6, name: 'Face Care Cream', category: 'Beauty', price: 149, unit: '50 g', icon: '🧴' , status: 'coming_soon' },
]

type SavedAddress = {
  id: string
  name: string
  phone: string
  address: string
  type: 'Home' | 'Work' | 'Other'
  isDefault: boolean
}

function normalizeSavedAddresses(value: unknown): SavedAddress[] {
  if (!Array.isArray(value)) return []

  const result: SavedAddress[] = value.map((item, index) => {
    if (typeof item === 'string') {
      return {
        id: `legacy-${Date.now()}-${index}`,
        name: '',
        phone: '',
        address: item,
        type: 'Other' as SavedAddress['type'],
        isDefault: index === 0,
      }
    }

    const data = item && typeof item === 'object'
      ? item as Partial<SavedAddress>
      : {}

    return {
      id: typeof data.id === 'string' ? data.id : `address-${Date.now()}-${index}`,
      name: typeof data.name === 'string' ? data.name : '',
      phone: typeof data.phone === 'string' ? data.phone : '',
      address: typeof data.address === 'string' ? data.address : '',
      type: (data.type === 'Home' || data.type === 'Work' || data.type === 'Other'
        ? data.type
        : 'Other') as SavedAddress['type'],
      isDefault: data.isDefault === true,
    }
  }).filter(item => item.address.trim().length > 0)

  if (result.length && !result.some(item => item.isDefault)) {
    result[0].isDefault = true
  }
  return result
}

type Order = {
  id: string
  items: { name: string; quantity: number; price: number }[]
  total: number
  customer: string
  phone: string
  address: string
  date: string
}

function App() {
  const [page, setPageState] = useState<Page>('Home')
  const pageHistory = useRef<Page[]>([])

  const setPage = (nextPage: Page) => {
    if (nextPage === page) return
    pageHistory.current.push(page)
    window.history.pushState({ xzCustomerPage: true }, '')
    setPageState(nextPage)
  }

  const goBack = (fallback: Page) => {
    if (pageHistory.current.length > 0) {
      window.history.back()
    } else {
      setPageState(fallback)
    }
  }

  useEffect(() => {
    const handleBrowserBack = () => {
      const previousPage = pageHistory.current.pop()
      if (previousPage) setPageState(previousPage)
    }

    window.addEventListener('popstate', handleBrowserBack)
    return () => window.removeEventListener('popstate', handleBrowserBack)
  }, [])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [cart, setCart] = useState<Record<number, number>>(() => {
    try {
      const raw = localStorage.getItem(customerStorageKey('cart'))
      const parsed: unknown = raw ? JSON.parse(raw) : {}
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}

      const restored: Record<number, number> = {}
      for (const [id, quantity] of Object.entries(parsed)) {
        const productId = Number(id)
        if (
          Number.isInteger(productId) && productId > 0 &&
          typeof quantity === 'number' &&
          Number.isInteger(quantity) && quantity > 0
        ) {
          restored[productId] = quantity
        }
      }
      return restored
    } catch {
      return {}
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(customerStorageKey('cart'), JSON.stringify(cart))
    } catch {
      setMessage('Cart could not be saved on this device.')
    }
  }, [cart])
  const [buyNowProductId, setBuyNowProductId] = useState<number | null>(null)
  const [savedProducts, setSavedProducts] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(customerStorageKey('wishlist'))
      const parsed: unknown = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed)
        ? parsed.filter((id): id is number => Number.isInteger(id))
        : []
    } catch {
      return []
    }
  })
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const raw = localStorage.getItem(customerStorageKey('orders'))
      const parsed: unknown = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed as Order[] : []
    } catch { return [] }
  })
  const [customer, setCustomer] = useState(() => localStorage.getItem(customerStorageKey('name')) || '')
  const [phone, setPhone] = useState(() => localStorage.getItem(customerStorageKey('phone')) || '')
  const [address, setAddress] = useState(() => localStorage.getItem(customerStorageKey('address')) || '')
  const [email, setEmail] = useState(() => localStorage.getItem(customerStorageKey('email')) || '')
  const [dob, setDob] = useState(() => localStorage.getItem(customerStorageKey('dob')) || '')
const [dobInputType, setDobInputType] = useState<'text' | 'date'>('text')
  const [alternatePhone, set_alternatePhone] = useState(() => localStorage.getItem(customerStorageKey('alternate_phone')) || '')
  const [gender, set_gender] = useState(() => localStorage.getItem(customerStorageKey('gender')) || '')
  const [houseNumber, set_houseNumber] = useState(() => localStorage.getItem(customerStorageKey('house_number')) || '')
  const [buildingName, set_buildingName] = useState(() => localStorage.getItem(customerStorageKey('building_name')) || '')
  const [street, set_street] = useState(() => localStorage.getItem(customerStorageKey('street')) || '')
  const [landmark, set_landmark] = useState(() => localStorage.getItem(customerStorageKey('landmark')) || '')
  const [area, set_area] = useState(() => localStorage.getItem(customerStorageKey('area')) || '')
  const [village, set_village] = useState(() => localStorage.getItem(customerStorageKey('village')) || '')
  const [city, set_city] = useState(() => localStorage.getItem(customerStorageKey('city')) || '')
  const [district, set_district] = useState(() => localStorage.getItem(customerStorageKey('district')) || '')
  const [regionState, set_regionState] = useState(() => localStorage.getItem(customerStorageKey('state')) || '')
  const [pincode, set_pincode] = useState(() => localStorage.getItem(customerStorageKey('pincode')) || '')
  const [country, set_country] = useState(() => localStorage.getItem(customerStorageKey('country')) || '')
  const [companyName, set_companyName] = useState(() => localStorage.getItem(customerStorageKey('company_name')) || '')
  const [addressType, set_addressType] = useState(() => localStorage.getItem(customerStorageKey('address_type')) || '')
  const [deliveryInstructions, set_deliveryInstructions] = useState(() => localStorage.getItem(customerStorageKey('delivery_instructions')) || '')

  const [message, setMessage] = useState('')

  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [accessToken, setAccessToken] = useState(
    () => localStorage.getItem('xz_customer_token') || ''
  )
  const [authLoading, setAuthLoading] = useState(false)
  const [otpCooldown, setOtpCooldown] = useState(0)
  const [profilePhoto, setProfilePhoto] = useState(
    () => localStorage.getItem(customerStorageKey('photo')) || ''
  )

  useEffect(() => {
    try {
      if (profilePhoto) localStorage.setItem(customerStorageKey('photo'), profilePhoto)
      else localStorage.removeItem(customerStorageKey('photo'))
    } catch {
      setMessage('Photo could not be saved. Please choose a smaller image.')
    }
  }, [profilePhoto])

useEffect(() => {
  if (page !== 'PhotoManager') return
  const timer = window.setTimeout(() => {
    (document.getElementById('xz-photo-camera-new') as HTMLInputElement | null)?.click()
  }, 150)
  return () => window.clearTimeout(timer)
}, [page])

  const [profilePrefs, setProfilePrefs] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(customerStorageKey('profile_prefs')) || '{}') }
    catch { return {} }
  })
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() => {
    try {
      return normalizeSavedAddresses(
        JSON.parse(localStorage.getItem(customerStorageKey('addresses')) || '[]')
      )
    } catch {
      return []
    }
  })
  const [addressDraft, setAddressDraft] = useState('')
  const [addressName, setAddressName] = useState(() => localStorage.getItem(customerStorageKey('name')) || '')
  const [addressPhone, setAddressPhone] = useState(() => localStorage.getItem(customerStorageKey('phone')) || '')
  const [savedAddressType, setSavedAddressType] = useState<SavedAddress['type']>('Home')
  const [addressIsDefault, setAddressIsDefault] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [selectedAddressId, setSelectedAddressId] = useState(() => {
    try {
      const list = normalizeSavedAddresses(
        JSON.parse(localStorage.getItem(customerStorageKey('addresses')) || '[]')
      )
      return list.find(item => item.isDefault)?.id || list[0]?.id || ''
    } catch {
      return ''
    }
  })
  const [appLanguage, setAppLanguage] = useState(() => localStorage.getItem(customerStorageKey('language')) || 'English')

  useEffect(() => {
    localStorage.setItem(customerStorageKey('profile_prefs'), JSON.stringify(profilePrefs))
  }, [profilePrefs])
  useEffect(() => {
    localStorage.setItem(customerStorageKey('addresses'), JSON.stringify(savedAddresses))
  }, [savedAddresses])
  useEffect(() => {
    localStorage.setItem(customerStorageKey('language'), appLanguage)
  }, [appLanguage])


  useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = window.setTimeout(() => {
      setOtpCooldown(value => Math.max(0, value - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [otpCooldown])

  useEffect(() => {
    localStorage.setItem(customerStorageKey('name'), customer)
    localStorage.setItem(customerStorageKey('phone'), phone)
    localStorage.setItem(customerStorageKey('address'), address)
    localStorage.setItem(customerStorageKey('email'), email)
    localStorage.setItem(customerStorageKey('dob'), dob)
  }, [customer, phone, address, email, dob])


  useEffect(() => {
    const token = localStorage.getItem('xz_customer_token')
    if (!token) return

    let cancelled = false

    fetch(`${API_BASE}/api/customer/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async response => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.detail || 'Session expired')
        return data
      })
      .then(data => {
        if (cancelled) return
        setAccessToken(token)
        if (data.full_name) {
          setCustomer(data.full_name)
          localStorage.setItem(customerStorageKey('name'), data.full_name)
        }
        if (data.phone) {
          setPhone(data.phone)
          localStorage.setItem(customerStorageKey('phone'), data.phone)
        }
      })
      .catch(() => {
        if (cancelled) return
        localStorage.removeItem('xz_customer_token')
        setAccessToken('')
        setMessage('Login session expired. Please login again.')
      })

    return () => { cancelled = true }
  }, [])

  async function sendCustomerOtp() {
    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setMessage('Enter a valid 10-digit mobile number.')
      return
    }

    setAuthLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API_BASE}/api/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() })
      })

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = Number(response.headers.get('Retry-After'))
          const match = String(data.detail || '').match(/(\d+)\s*seconds?/i)
          setOtpCooldown(retryAfter > 0 ? retryAfter : match ? Number(match[1]) : 60)
        }
        throw new Error(data.detail || 'OTP request failed')
      }

      setOtpSent(true)
      setOtpCooldown(60)
      setMessage(
        data.debug_otp
          ? `Development OTP: ${data.debug_otp}. SMS was not sent.`
          : (data.message || 'OTP sent. Check your mobile.')
      )
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'OTP request failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  async function verifyCustomerOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!/^[0-9]{6}$/.test(otp.trim())) {
      setMessage('Enter the 6-digit OTP.')
      return
    }

    setAuthLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API_BASE}/api/customer/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), otp: otp.trim() })
      })

      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.detail || 'OTP verification failed')
      if (!data.access_token) throw new Error('Access token missing from login response.')

      if (!data.customer?.id) {
      throw new Error('Customer ID missing from login response.');
    }
    localStorage.setItem('xz_customer_active_id', String(data.customer.id));
    localStorage.setItem('xz_customer_token', data.access_token);
    window.location.reload();
    return;
      setAccessToken(data.access_token)

      if (data.customer?.phone) {
        setPhone(data.customer.phone)
        localStorage.setItem(customerStorageKey('phone'), data.customer.phone)
      }

      if (data.customer?.full_name) {
        setCustomer(data.customer.full_name)
        localStorage.setItem(customerStorageKey('name'), data.customer.full_name)
      }

      setOtp('')
      setOtpSent(false)
      setMessage('Customer login successful.')
      setPage('Home')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Login failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  function logoutCustomer() {
    localStorage.removeItem('xz_customer_token');
    localStorage.removeItem('xz_customer_active_id');
    window.location.reload();
  }


  function toggleSaved(id: number) {
    const next = savedProducts.includes(id)
      ? savedProducts.filter((savedId) => savedId !== id)
      : [...savedProducts, id]

    setSavedProducts(next)
    try {
      localStorage.setItem(customerStorageKey('wishlist'), JSON.stringify(next))
    } catch {
      setMessage('Wishlist could not be saved on this device.')
    }
  }

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    return products.filter((p) => {
      const matchCategory =
        category === 'All' || p.category.toLowerCase() === category.toLowerCase()

      const matchSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.unit.toLowerCase().includes(query)

      return matchCategory && matchSearch
    })
  }, [category, search])

  const savedProductItems = products.filter((p) => savedProducts.includes(p.id))
  const cartItems = products.filter((p) => (cart[p.id] || 0) > 0)
  const cartCount = Object.values(cart).reduce((sum, n) => sum + n, 0)
  const total = cartItems.reduce((sum, p) => sum + p.price * cart[p.id], 0)

  function add(id: number) {
    setCart((old) => ({ ...old, [id]: (old[id] || 0) + 1 }))
  }

  function changeQuantity(id: number, amount: number) {
    setCart((old) => {
      const next = { ...old }
      const quantity = (next[id] || 0) + amount
      if (quantity <= 0) delete next[id]
      else next[id] = quantity
      return next
    })
  }

  function buyNow(id: number) {
    const product = products.find((p) => p.id === id)
    if (!product || product.status !== 'available') return
    setBuyNowProductId(id)
    setMessage('')
    setPage('Checkout')
  }

  function openCategory(name: string) {
    setCategory(name)
    setSearch('')
    setPage('Categories')
  }

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const selectedItems = buyNowProductId !== null
      ? products.filter((p) => p.id === buyNowProductId)
      : cartItems

    const selectedTotal = selectedItems.reduce(
      (sum, p) => sum + p.price * (buyNowProductId !== null ? 1 : cart[p.id]),
      0
    )

    if (selectedItems.length === 0) return
  const chosenAddress = savedAddresses.find(item => item.id === selectedAddressId)
  const orderCustomer = chosenAddress?.name || customer
  const orderPhone = chosenAddress?.phone || phone
  const orderAddress = chosenAddress?.address || address


    const order: Order = {
      id: `XZ${Date.now().toString().slice(-8)}`,
      items: selectedItems.map((p) => ({
        name: p.name,
        quantity: buyNowProductId !== null ? 1 : cart[p.id],
        price: p.price,
      })),
      total: selectedTotal,
      customer: orderCustomer,
      phone: orderPhone,
      address: orderAddress,
      date: new Date().toLocaleString(),
    }

    const updatedOrders = [order, ...orders]
  try {
    localStorage.setItem(customerStorageKey('orders'), JSON.stringify(updatedOrders))
  } catch {
    setMessage('Order created, but could not be saved on this device.')
  }
  setOrders(updatedOrders)
    if (buyNowProductId === null) setCart({})
    setBuyNowProductId(null)
    setMessage(`Demo order ${order.id} successfully created!`)
    setPage('Orders')
  }

  function ProductGrid({ items = filteredProducts }: { items?: typeof products }) {
    return (
      <div className="product-grid">
        {items.map((p) => (
          <article className="product-card" key={p.id}>
            <div className="product-picture">
              <button
                className="wishlist-heart"
                type="button"
                aria-label={savedProducts.includes(p.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                title={savedProducts.includes(p.id) ? 'Remove from Wishlist' : 'Save to Wishlist'}
                onClick={() => toggleSaved(p.id)}
              >
                {savedProducts.includes(p.id) ? '❤️' : '♡'}
              </button>
              <span className="product-emoji">{p.icon}</span>
            </div>
            <div className="product-details">
              <strong>{p.name}</strong>
              <small>{p.unit}</small>
              <div className={`stock-badge stock-${p.status}`}>
                {p.status === 'available' ? 'AVAILABLE' :
                 p.status === 'out_of_stock' ? 'OUT OF STOCK' : 'COMING SOON'}
              </div>
              <div className="product-buy-row">
                <b>₹{p.price}</b>
                {p.status === 'available' ? (
                  <div className="product-purchase-actions">
                    <button type="button" onClick={() => add(p.id)}>
                      {cart[p.id] ? `+ ${cart[p.id]}` : 'ADD +'}
                    </button>
                    <button
                      type="button"
                      className="buy-now-button"
                      onClick={() => buyNow(p.id)}
                    >
                      BUY NOW
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </article>
        ))}
        {items.length === 0 && (
          <p className="empty-state">No products found. Try another search.</p>
        )}
      </div>
    )
  }

  return (
    <main className="xz-app">
      {page === "Home" && (
      <header className="top-header">
        <div className="brand-row">
          <img className="brand-mark brand-logo" src="/xz-supermart-logo.png" alt="XZ SuperMart" />
          <div className="brand-name">
            XZ <span>SUPERMART</span>
            <small>हर ज़रूरत, एक ही जगह!</small>
          </div>
          <button
          className="header-search-icon"
          type="button"
          aria-label="Search products"
          title="Search"
          onClick={() => {
            setCategory('All')
            setPage('Search')
          }}
        >⌕</button>
          <button
            className="header-wishlist-icon"
            type="button"
            aria-label="My Wishlist"
            title="My Wishlist"
            onClick={() => setPage('Wishlist')}
          >
            ❤️
            {savedProducts.length > 0 && (
              <span className="wishlist-count">{savedProducts.length}</span>
            )}
          </button>
        </div>
        
        
      </header>
      )}

      {page === 'Search' && (
        <section className="content-section page-panel">
          <div className="section-heading">
            <div>
              <h2>Search Products</h2>
              <p className="page-subtitle">Find products across categories.</p>
            </div>
            <button className="text-action" onClick={() => setPage('Home')}>
              ← Back
            </button>
          </div>

          <label className="search-box">
            <span>🔎</span>
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products and categories"
              aria-label="Search products"
            />
            {search && (
              <button
                className="clear-search"
                onClick={() => setSearch('')}
                type="button"
              >✕</button>
            )}
          </label>

          <div className="section-heading page-products-heading">
            <div>
              <h2>Search Results</h2>
              <p>Matching products</p>
            </div>
          </div>
          <ProductGrid />
        </section>
      )}


      {page === 'Home' && (
        <>
          <section className="welcome-section">
            <div>
              <span className="eyebrow">WELCOME TO XZ</span>
              <h1>Everything you need,<br /><span>all in one place.</span></h1>
              <p>Shop local. Live easy.</p>
            </div>
            <div className="welcome-art">🛍️</div>
          </section>

          <section className="quick-services">
            <button onClick={() => openCategory('Grocery')}><span>⚡</span><strong>Quick delivery</strong><small>Daily essentials</small></button>
            <button onClick={() => openCategory('Fashion')}><span>👕</span><strong>Fashion & style</strong><small>Explore clothing</small></button>
            <button onClick={() => openCategory('All')}><span>🛒</span><strong>All stores</strong><small>Explore nearby</small></button>
          </section>

          <section className="content-section">
            <div className="section-heading"><div><h2>Shop by category</h2><p>Choose a category</p></div></div>
            <div className="category-grid">
              {categories.map((c) => (
                <button className="category-item" key={c.name} onClick={() => openCategory(c.name)}>
                  <span>{c.icon}</span><small>{c.name}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="offer-banner">
            <div><span>XZ SPECIAL</span><h2>Your local market<br />is now in your pocket!</h2><p>Discover local products.</p></div>
            <div className="offer-art">🎁</div>
          </section>

          <section className="content-section">
            <div className="section-heading"><div><h2>Popular products</h2><p>Explore our collection</p></div></div>
            <ProductGrid />
          </section>
        </>
      )}

      {page === 'Categories' && (
        <section className="content-section page-panel">
          <h2>Shop Categories</h2>
          <p className="page-subtitle">Select a category to explore products.</p>
          <div className="category-grid">
            {categories.map((c) => (
              <button className={`category-item ${category === c.name ? 'selected' : ''}`} key={c.name} onClick={() => setCategory(c.name)}>
                <span>{c.icon}</span><small>{c.name}</small>
              </button>
            ))}
          </div>
          <div className="section-heading page-products-heading">
            <div><h2>{category === 'All' ? 'All products' : category}</h2><p>Live seller products coming soon</p></div>
            <button className="text-action" onClick={() => setCategory('All')}>Show all</button>
          </div>
          <ProductGrid />
        </section>
      )}

      {page === 'Wishlist' && (
        <section className="content-section page-panel">
          <div className="section-heading">
            <div>
              <h2>❤️ My Wishlist</h2>
              <p className="page-subtitle">
                {savedProductItems.length} saved products
              </p>
            </div>
            <button className="text-action" onClick={() => setPage('Home')}>
              ← Back
            </button>
          </div>

          {savedProductItems.length === 0 ? (
            <p className="empty-state">
              Your Wishlist is empty. Tap ♡ on any product to save it here.
            </p>
          ) : (
            <ProductGrid items={savedProductItems} />
          )}
        </section>
      )}

      {page === 'Cart' && (
        <section className="content-section page-panel">
          <h2>My Cart ({cartCount})</h2>
          <p className="page-subtitle">Review your selected products.</p>
          {cartItems.length === 0 ? (
            <div className="empty-page"><span>🛒</span><h3>Your cart is empty</h3><p>Add products to continue shopping.</p><button className="primary-button" onClick={() => setPage('Home')}>Start shopping</button></div>
          ) : (
            <>
              {cartItems.map((p) => (
                <article className="cart-item" key={p.id}>
                  <span className="cart-emoji">{p.icon}</span>
                  <div className="cart-item-info"><strong>{p.name}</strong><small>₹{p.price} × {cart[p.id]}</small><b>₹{p.price * cart[p.id]}</b></div>
                  <div className="quantity-control">
                    <button onClick={() => changeQuantity(p.id, -1)} aria-label="Decrease quantity">−</button>
                    <strong>{cart[p.id]}</strong>
                    <button onClick={() => add(p.id)} aria-label="Increase quantity">+</button>
                  </div>
                </article>
              ))}
              <div className="total-row"><strong>Subtotal</strong><strong>₹{total}</strong></div>
              <div className="total-row"><strong>Delivery fee</strong><strong>Calculated later</strong></div>
              <div className="total-row grand-total"><strong>Product total</strong><strong>₹{total}</strong></div>
              <button className="primary-button full-button" onClick={() => setPage('Checkout')}>Proceed to checkout</button>
            </>
          )}
        </section>
      )}

      {page === 'Checkout' && (
        <section className="content-section page-panel">
          <h2>Checkout</h2>
          <p className="page-subtitle">Enter delivery details for this demo order.</p>
          <div className="checkout-summary"><strong>Order summary</strong><span>{cartCount} items · ₹{total}</span></div>
          <form className="checkout-form" onSubmit={placeOrder}>
            <label>Customer name<input required value={customer} onChange={(e) => { setCustomer(e.target.value); localStorage.setItem(customerStorageKey('name'), e.target.value) }} placeholder="Your full name" /></label>
            <label>Mobile number<input required type="tel" pattern="[0-9]{10}" value={phone} onChange={(e) => { setPhone(e.target.value); localStorage.setItem(customerStorageKey('phone'), e.target.value) }} placeholder="10 digit mobile number" /></label>
            {savedAddresses.length > 0 && (
              <label>Choose saved address
                <select
                  value={selectedAddressId}
                  onChange={e => {
                    const id = e.target.value
                    setSelectedAddressId(id)
                    const item = savedAddresses.find(entry => entry.id === id)
                    if (item) {
                      setAddress(item.address)
                      setCustomer(item.name || customer)
                      setPhone(item.phone || phone)
                    }
                  }}
                >
                  <option value="">Use another address</option>
                  {savedAddresses.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.type} — {item.name || item.address}
                      {item.isDefault ? ' (Default)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>Delivery address<textarea required value={address} onChange={(e) => {
              setAddress(e.target.value)
              setSelectedAddressId('')
              localStorage.setItem(customerStorageKey('address'), e.target.value)
            }} placeholder="House number, street, area, city" rows={3} /></label>
            <p className="demo-note">Demo only: no payment will be collected and no delivery will be booked.</p>
            <button className="primary-button full-button" type="submit" disabled={!cartCount}>Place demo order · ₹{total}</button>
          </form>
        </section>
      )}

      {page === 'Orders' && (
        <section className="content-section page-panel">
          <h2>My Orders</h2>
          <p className="page-subtitle">Your orders created in this session.</p>
          {message && <p className="success-message">{message}</p>}
          {orders.length === 0 ? (
            <div className="empty-page"><span>📦</span><h3>No orders yet</h3><p>Your placed demo orders will appear here.</p><button className="primary-button" onClick={() => setPage('Home')}>Explore products</button></div>
          ) : orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-title"><strong>Order {order.id}</strong><span>Demo order</span></div>
              <small>{order.date}</small>
              {order.items.map((item) => <p key={item.name}>{item.name} × {item.quantity} — ₹{item.price * item.quantity}</p>)}
              <div className="total-row"><strong>Total</strong><strong>₹{order.total}</strong></div>
              <small>Delivery address: {order.address}</small>
              <p className="demo-note">Demo order only · Not sent to a store.</p>
            </article>
          ))}
        </section>
      )}

      
      {page === 'Account' && (
        <section className="content-section page-panel account-page">
          <h2>My Account</h2>
          <div className="account-card">
            <span
              className="account-photo-trigger"
              role="button"
              tabIndex={0}
              aria-label="Change profile photo"
              title="Change profile photo"
              onClick={() => setPage('PhotoManager')}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPage('PhotoManager');
                }
              }}
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt="Customer profile"
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : '👤'}
            </span>
            <strong>{customer || 'Customer'}</strong>
            <small>{phone || 'Mobile number not added'}</small>
          </div>
          <button className="account-action" onClick={() => setPage('EditProfile')}>
            ✏️ Edit Profile <span>›</span>
          </button>
          <button className="account-action" onClick={() => setPage('Orders')}>
            📦 My Orders <span>›</span>
          </button>
          <button className="account-action" onClick={() => setPage('Cart')}>
            🛒 My Cart ({cartCount}) <span>›</span>
          </button>
            {([
            ['Addresses', '📍 My Addresses'],
            ['Wallet', '👛 My Wallet'],
            ['Payments', '💳 My Payments'],
            ['Rewards', '🎁 Rewards & Offers'],
            ['Referral', '🤝 Refer & Earn'],
            ['Notifications', '🔔 Notifications'],
            ['Support', '🎧 Customer Support'],
            ['Training', '📘 Training / App Guide'],
            ['Security', '🔐 Account & Security'],
            ['Settings', '⚙️ Settings'],
          ] as [Page, string][]).map(([target, label]) => (
            <button key={target} type="button" className="account-action"
              onClick={() => { setMessage(''); setPage(target) }}>
              {label} <span>›</span>
            </button>
          ))}
<button type="button" className="account-action" onClick={logoutCustomer}>
            Logout <span>›</span>
          </button>
          </section>
      )}


      {page === 'Addresses' && (
        <section className="content-section page-panel login-page">
          <h2>My Addresses</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>

          <form className="profile-form" onSubmit={e => {
            e.preventDefault()
            if (!addressName.trim() || !/^[0-9]{10}$/.test(addressPhone.trim()) || !addressDraft.trim()) return

            const id = editingAddressId || `XZADDR${Date.now()}`
            const makeDefault = addressIsDefault || savedAddresses.length === 0

            setSavedAddresses(old => {
              let updated = old
                .filter(item => item.id !== editingAddressId)
                .map(item => ({ ...item, isDefault: makeDefault ? false : item.isDefault }))

              updated.push({
                id,
                name: addressName.trim(),
                phone: addressPhone.trim(),
                address: addressDraft.trim(),
                type: savedAddressType,
                isDefault: makeDefault,
              })

              if (!updated.some(item => item.isDefault) && updated.length) {
                updated[0] = { ...updated[0], isDefault: true }
              }
              return updated
            })

            setSelectedAddressId(id)
            setAddress(addressDraft.trim())
            setCustomer(addressName.trim())
            setPhone(addressPhone.trim())
            setEditingAddressId(null)
            setAddressName(customer)
            setAddressPhone(phone)
            setAddressDraft('')
            setSavedAddressType('Home')
            setAddressIsDefault(false)
          }}>
            <label>Recipient name
              <input required value={addressName} onChange={e => setAddressName(e.target.value)} placeholder="Person receiving the order" />
            </label>
            <label>Mobile number
              <input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={addressPhone} onChange={e => setAddressPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10 digit mobile number" />
            </label>
            <label>Address type
              <select value={savedAddressType} onChange={e => setSavedAddressType(e.target.value as SavedAddress['type'])}>
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label>Full delivery address
              <textarea required value={addressDraft} onChange={e => setAddressDraft(e.target.value)} placeholder="House, street, landmark, area, city, district, state and PIN code" rows={4} />
            </label>
            <label>
              <input type="checkbox" checked={addressIsDefault} onChange={e => setAddressIsDefault(e.target.checked)} />
              Set as default address
            </label>
            <button className="account-action" type="submit">
              {editingAddressId ? 'Update Address' : 'Save Address'}
            </button>
            {editingAddressId && (
              <button type="button" className="account-action" onClick={() => {
                setEditingAddressId(null)
                setAddressName(customer)
                setAddressPhone(phone)
                setAddressDraft('')
                setSavedAddressType('Home')
                setAddressIsDefault(false)
              }}>Cancel Edit</button>
            )}
          </form>

          {savedAddresses.map(item => (
            <div className="account-card" key={item.id}>
              <strong>{item.type} {item.isDefault ? '· Default' : ''}</strong>
              <p>{item.name} · {item.phone}</p>
              <p>{item.address}</p>
              <button className="account-action" onClick={() => {
                setEditingAddressId(item.id)
                setAddressName(item.name)
                setAddressPhone(item.phone)
                setAddressDraft(item.address)
                setSavedAddressType(item.type)
                setAddressIsDefault(item.isDefault)
              }}>Edit</button>
              {!item.isDefault && (
                <button className="account-action" onClick={() => {
                  setSavedAddresses(old => old.map(entry => ({
                    ...entry,
                    isDefault: entry.id === item.id,
                  })))
                  setSelectedAddressId(item.id)
                }}>Set Default</button>
              )}
              <button className="account-action" onClick={() => {
                setSavedAddresses(old => {
                  const remaining = old.filter(entry => entry.id !== item.id)
                  if (remaining.length && !remaining.some(entry => entry.isDefault)) {
                    remaining[0] = { ...remaining[0], isDefault: true }
                  }
                  return remaining
                })
                if (selectedAddressId === item.id) {
                  const next = savedAddresses.find(entry => entry.id !== item.id)
                  setSelectedAddressId(next?.id || '')
                  if (next) setAddress(next.address)
                }
              }}>Delete</button>
            </div>
          ))}
          {savedAddresses.length === 0 && <p>No saved addresses yet. Add your first address above.</p>}
          <p className="demo-note">Device location and map pin integration are not enabled yet.</p>
        </section>
      )}

      {page === 'Wallet' && (
        <section className="content-section page-panel login-page">
          <h2>My Wallet</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <div className="account-card"><h3>Wallet Balance</h3><strong>₹0.00</strong></div>
          <p>Wallet transactions and Add Money require secure wallet and payment API integration. Not active yet.</p>
        </section>
      )}

      {page === 'Payments' && (
        <section className="content-section page-panel login-page">
          <h2>My Payments</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <p>Payment history and saved payment methods will appear after secure payment gateway integration.</p>
        </section>
      )}

      {page === 'Rewards' && (
        <section className="content-section page-panel login-page">
          <h2>Rewards & Offers</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <p>Coupons, cashback and reward points will appear when the rewards service is connected.</p>
        </section>
      )}

      {page === 'Referral' && (
        <section className="content-section page-panel login-page">
          <h2>Refer & Earn</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <p>Your referral code and shareable app link require referral backend integration.</p>
        </section>
      )}

      {page === 'Notifications' && (
        <section className="content-section page-panel login-page">
          <h2>Notifications</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          {([
            ['orders', 'Order Updates'], ['offers', 'Offers and Promotions'],
            ['delivery', 'Delivery Updates'], ['account', 'Account Alerts']
          ] as [string, string][]).map(([key, label]) => (
            <label className="account-action" key={key}>
              {label}
              <input type="checkbox" checked={!!profilePrefs[key]}
                onChange={e => setProfilePrefs(old => ({ ...old, [key]: e.target.checked }))} />
            </label>
          ))}
          <p>Preferences are saved on this device. Push delivery needs notification service integration.</p>
        </section>
      )}

      {page === 'Support' && (
        <section className="content-section page-panel login-page">
          <h2>Customer Support</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <p>Contact and ticket tracking will be activated after the support API is connected.</p>
        </section>
      )}

      {page === 'Training' && (
        <section className="content-section page-panel login-page">
          <h2>Customer App Guide</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <ol>
            <li>Browse products from Home or Categories.</li>
            <li>Add products to your Cart.</li>
            <li>Review your delivery address and order.</li>
            <li>Track order status in My Orders.</li>
            <li>Contact support if you need help.</li>
          </ol>
          <p>Video lessons and quizzes are pending.</p>
        </section>
      )}

      {page === 'Security' && (
        <section className="content-section page-panel login-page">
          <h2>Account & Security</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          <p>Login status: {accessToken ? 'Logged in' : 'Not logged in'}</p>
          {accessToken && <button className="account-action" onClick={logoutCustomer}>Logout from this device</button>}
        </section>
      )}

      {page === 'Settings' && (
        <section className="content-section page-panel login-page">
          <h2>Settings</h2>
          <button className="account-action back-button" onClick={() => goBack('Account')}>‹</button>
          {([
            ['Language', 'Language'], ['Privacy', 'Privacy'],
            ['Appearance', 'Appearance'], ['LocationSettings', 'Location Settings'],
            ['AppPermissions', 'App Permissions'], ['Storage', 'Data & Storage'],
            ['Policies', 'Terms & Policies']
          ] as [Page, string][]).map(([target, label]) => (
            <button className="account-action" key={target} onClick={() => setPage(target)}>
              {label} <span>›</span>
            </button>
          ))}
        </section>
      )}

      {page === 'Language' && (
        <section className="content-section page-panel login-page">
          <h2>Language</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <label>App Language
            <select value={appLanguage} onChange={e => setAppLanguage(e.target.value)}>
              <option>English</option><option>Hindi</option>
            </select>
          </label>
          <p>Preference saved. Full translation of every screen is not yet complete.</p>
        </section>
      )}

      {page === 'Privacy' && (
        <section className="content-section page-panel login-page">
          <h2>Privacy</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <p>Server-side privacy controls and data export require backend integration.</p>
        </section>
      )}

      {page === 'Appearance' && (
        <section className="content-section page-panel login-page">
          <h2>Appearance</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <p>Current app appearance is preserved. Theme switching is not activated yet.</p>
        </section>
      )}

      {page === 'LocationSettings' && (
        <section className="content-section page-panel login-page">
          <h2>Location Settings</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <p>Manage your delivery location in My Addresses. Device location integration is pending.</p>
        </section>
      )}

      {page === 'AppPermissions' && (
        <section className="content-section page-panel login-page">
          <h2>App Permissions</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <p>Camera, location and notification permissions are managed by Android/browser settings. Native permission controls are pending.</p>
        </section>
      )}

      {page === 'Storage' && (
        <section className="content-section page-panel login-page">
          <h2>Data & Storage</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <p>Saved addresses and notification preferences are stored on this device.</p>
          <button className="account-action" onClick={() => {
            setSavedAddresses([])
            setProfilePrefs({})
            setMessage('Local preferences cleared.')
          }}>Clear local preferences</button>
        </section>
      )}

      {page === 'Policies' && (
        <section className="content-section page-panel login-page">
          <h2>Terms & Policies</h2>
          <button className="account-action back-button" onClick={() => goBack('Settings')}>‹</button>
          <p>Published Terms, Privacy, Delivery and Return/Refund policies must be linked before launch.</p>
        </section>
      )}

      
      {page === 'PhotoManager' && (
        <section className="content-section page-panel login-page">
          <button type="button" className="account-action back-button"
            onClick={() => goBack('EditProfile')} aria-label="Back to Edit Profile" title="Back to Edit Profile">‹</button>
          <h2>Profile Photo</h2>
          {profilePhoto && (
            <img src={profilePhoto} alt="Current profile photo"
              style={{width:104,height:104,borderRadius:'50%',objectFit:'cover'}} />
          )}
          <button type="button" className="account-action"
            onClick={() => document.getElementById('xz-photo-camera-new')?.click()}>
            📷 Open Camera
          </button>
          
          
          <input id="xz-photo-camera-new" hidden type="file"
            accept="image/*" capture="environment"
            onChange={e => {
              const input = e.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              if (!file.type.startsWith('image/')) {
                setMessage('Please choose an image file.');
                input.value = '';
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result !== 'string') {
                  setMessage('Could not read this image.');
                  return;
                }
                const image = new Image();
                image.onload = () => {
                  const canvas = document.createElement('canvas');
                  const scale = Math.min(1, 512 / Math.max(image.width, image.height));
                  canvas.width = Math.max(1, Math.round(image.width * scale));
                  canvas.height = Math.max(1, Math.round(image.height * scale));
                  const context = canvas.getContext('2d');
                  if (!context) {
                    setMessage('Could not process this image.');
                    return;
                  }
                  context.fillStyle = '#ffffff';
                  context.fillRect(0, 0, canvas.width, canvas.height);
                  context.drawImage(image, 0, 0, canvas.width, canvas.height);
                  setProfilePhoto(canvas.toDataURL('image/jpeg', 0.82));
                  setMessage('Profile photo updated.');
                  goBack('EditProfile');
                };
                image.onerror = () => setMessage('Could not process this image.');
                image.src = reader.result;
              };
              reader.onerror = () => setMessage('Could not read this image.');
              reader.readAsDataURL(file);
              input.value = '';
            }} />
          <input id="xz-photo-gallery-new" hidden type="file" accept="image/*"
            onChange={e => {
              const input = e.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              if (!file.type.startsWith('image/')) {
                setMessage('Please choose an image file.');
                input.value = '';
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result !== 'string') {
                  setMessage('Could not read this image.');
                  return;
                }
                const image = new Image();
                image.onload = () => {
                  const canvas = document.createElement('canvas');
                  const scale = Math.min(1, 512 / Math.max(image.width, image.height));
                  canvas.width = Math.max(1, Math.round(image.width * scale));
                  canvas.height = Math.max(1, Math.round(image.height * scale));
                  const context = canvas.getContext('2d');
                  if (!context) {
                    setMessage('Could not process this image.');
                    return;
                  }
                  context.fillStyle = '#ffffff';
                  context.fillRect(0, 0, canvas.width, canvas.height);
                  context.drawImage(image, 0, 0, canvas.width, canvas.height);
                  setProfilePhoto(canvas.toDataURL('image/jpeg', 0.82));
                  setMessage('Profile photo updated.');
                  goBack('EditProfile');
                };
                image.onerror = () => setMessage('Could not process this image.');
                image.src = reader.result;
              };
              reader.onerror = () => setMessage('Could not read this image.');
              reader.readAsDataURL(file);
              input.value = '';
            }} />
          {profilePhoto && (
            <button type="button" className="account-action back-button"
              onClick={() => {
                setProfilePhoto('');
                setMessage('Profile photo removed.');
                goBack('EditProfile');
              }}>Remove Photo</button>
          )}
        </section>
      )}

      {page === 'AvatarSelection' && (
        <section className="content-section page-panel login-page">
          <button type="button" className="account-action back-button"
            onClick={() => goBack('EditProfile')} aria-label="Back to Edit Profile" title="Back to Edit Profile">‹</button>
          <h2>Choose Your Avatar</h2>
          <div className="profile-avatar-grid">
            {['👨🏻','👩🏻','👨🏽','👩🏽','🧑🏻','🧑🏽','🦸','😊'].map(avatar => (
              <button key={avatar} type="button"
                onClick={() => {
                  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="60" fill="#eeeeee"/><text x="60" y="82" text-anchor="middle" font-size="66">${avatar}</text></svg>`;
                  setProfilePhoto('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
                  setMessage('Avatar selected.');
                  goBack('EditProfile');
                }}>{avatar}</button>
            ))}
          </div>
        </section>
      )}

{page === 'EditProfile' && (
        <section className="content-section page-panel edit-profile-page">
          <h2>Edit Profile</h2>
          <form className="profile-form" onSubmit={(e) => {
            e.preventDefault()
            localStorage.setItem(customerStorageKey('alternate_phone'), alternatePhone)
            localStorage.setItem(customerStorageKey('gender'), gender)
            localStorage.setItem(customerStorageKey('house_number'), houseNumber)
            localStorage.setItem(customerStorageKey('building_name'), buildingName)
            localStorage.setItem(customerStorageKey('street'), street)
            localStorage.setItem(customerStorageKey('landmark'), landmark)
            localStorage.setItem(customerStorageKey('area'), area)
            localStorage.setItem(customerStorageKey('village'), village)
            localStorage.setItem(customerStorageKey('city'), city)
            localStorage.setItem(customerStorageKey('district'), district)
            localStorage.setItem(customerStorageKey('state'), regionState)
            localStorage.setItem(customerStorageKey('pincode'), pincode)
            localStorage.setItem(customerStorageKey('country'), country)
            localStorage.setItem(customerStorageKey('company_name'), companyName)
            localStorage.setItem(customerStorageKey('address_type'), addressType)
            localStorage.setItem(customerStorageKey('delivery_instructions'), deliveryInstructions)
            setMessage('Profile saved successfully.')
            setPage('Account')
          }}>
            <div className="profile-photo-editor">
              <p>Profile Photo</p>
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt="Customer profile"
                  style={{ width: 104, height: 104, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div
                  aria-label="No profile photo selected"
                  style={{ width: 104, height: 104, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 42, background: '#eeeeee' }}
                >👤</div>
              )}
              
              
            </div>

            
            <input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Enter full name" required />
            <input type="tel" value={phone} readOnly placeholder="Mobile number linked to account" />
            <input type="tel" value={alternatePhone} onChange={e => set_alternatePhone(e.target.value)} placeholder="Enter alternate mobile number (optional)" />
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter email address" />
            <input
              type={dob ? 'date' : dobInputType}
              value={dob}
              onChange={e => setDob(e.target.value)}
              onFocus={() => setDobInputType('date')}
              onBlur={() => { if (!dob) setDobInputType('text') }}
              placeholder="Date of Birth"
            />
            <select value={gender} onChange={e => set_gender(e.target.value)}>
              <option value="">Select gender (optional)</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
            </select>
            <input value={houseNumber} onChange={e => set_houseNumber(e.target.value)} placeholder="House / Flat / Door number" />
            <input value={buildingName} onChange={e => set_buildingName(e.target.value)} placeholder="Building / Society name" />
            <input value={street} onChange={e => set_street(e.target.value)} placeholder="Street / Road" />
            <input value={landmark} onChange={e => set_landmark(e.target.value)} placeholder="Nearby landmark" />
            <input value={area} onChange={e => set_area(e.target.value)} placeholder="Area / Mohalla" />
            <input value={village} onChange={e => set_village(e.target.value)} placeholder="Village (if applicable)" />
            <input value={city} onChange={e => set_city(e.target.value)} placeholder="City / Town" />
            <input value={district} onChange={e => set_district(e.target.value)} placeholder="District" />
            <input value={regionState} onChange={e => set_regionState(e.target.value)} placeholder="State" />
            <input inputMode="numeric" maxLength={6} value={pincode} onChange={e => set_pincode(e.target.value.replace(/\D/g, '').slice(0,6))} placeholder="Enter 6-digit PIN Code" />
            <input value={country} onChange={e => set_country(e.target.value)} placeholder="Country" />
            <input value={companyName} onChange={e => set_companyName(e.target.value)} placeholder="Company / Office name (optional)" />
            <select value={addressType} onChange={e => set_addressType(e.target.value)}>
              <option value="">Select address type</option><option>Home</option><option>Office</option><option>Other</option>
            </select>
            <textarea rows={3} value={address} onChange={e => setAddress(e.target.value)} placeholder="Complete address / additional details" />
            <textarea rows={2} value={deliveryInstructions} onChange={e => set_deliveryInstructions(e.target.value)} placeholder="Delivery instructions (optional)" />
<button type="submit" className="account-action">Save Profile</button>

          </form>
        </section>
      )}

      {page === 'Login' && (
        <section className="content-section page-panel login-page">
          <h2>Customer Login</h2>
          <div className="customer-auth-panel">
            {accessToken ? (
              <>
                <p className="success-message">✓ Customer is logged in.</p>
                <button type="button" className="account-action" onClick={logoutCustomer}>
                  Logout <span>›</span>
                </button>
              </>
            ) : (
              <>
                <h3>Customer Login</h3>
                <label>
                  Mobile number
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={e => {
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      localStorage.setItem(customerStorageKey('phone'), e.target.value.replace(/\D/g, '').slice(0, 10))
                    }}
                    placeholder="10-digit mobile number"
                  />
                </label>

                {otpCooldown > 0 ? (
                  <p className="demo-note" aria-live="polite">
                    {`Resend OTP in ${String(Math.floor(otpCooldown / 60)).padStart(2, '0')}:${String(otpCooldown % 60).padStart(2, '0')}`}
                  </p>
                ) : (
                  <button
                    type="button"
                    className="account-action"
                    disabled={authLoading}
                    onClick={sendCustomerOtp}
                  >
                    {authLoading ? 'Please wait...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                  </button>
                )}

                {otpSent && (
                  <form onSubmit={verifyCustomerOtp}>
                    <label>
                      Enter 6-digit OTP
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter OTP"
                        required
                      />
                    </label>
                    <button type="submit" className="account-action" disabled={authLoading}>
                      {authLoading ? 'Verifying...' : 'Verify OTP & Login'}
                    </button>
                  </form>
                )}
                <p className="demo-note">
                  Only approved and active customer accounts can login.
                  Development OTP is for testing; production requires SMS configuration.
                </p>
              </>
            )}
          </div>
        </section>
      )}

      <nav className="bottom-nav" aria-label="Main navigation">
        {([
          { name: 'Home', icon: '⌂' },
          { name: 'Categories', icon: '▦' },

          { name: 'Cart', icon: '🛒' },
          { name: 'Orders', icon: '▤' },
          { name: 'Account', icon: '♙' },
        ] as { name: Page; icon: string }[]).map((tab) => (
          <button key={tab.name} className={page === tab.name || (tab.name === 'Cart' && page === 'Checkout') || (tab.name === 'Account' && page === 'Login') ? 'active' : ''} onClick={() => { setMessage(''); setPage(tab.name) }}>
            <span>{tab.icon}</span>
            <small>{tab.name}{tab.name === 'Cart' && cartCount > 0 ? ` (${cartCount})` : ''}</small>
          </button>
        ))}
      </nav>
    </main>
  )
}

export default App
