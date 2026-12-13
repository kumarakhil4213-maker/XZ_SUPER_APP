import { useMemo, useState, type FormEvent } from 'react'
import './App.css'

type Page = 'Home' | 'Categories' | 'Cart' | 'Checkout' | 'Orders' | 'Account'

const categories = [
  { name: 'Grocery', icon: '🥦' },
  { name: 'Food', icon: '🍔' },
  { name: 'Fashion', icon: '👕' },
  { name: 'Electronics', icon: '📱' },
  { name: 'Beauty', icon: '💄' },
  { name: 'Pharmacy', icon: '💊' },
  { name: 'Home', icon: '🏠' },
]

const products = [
  { id: 1, name: 'Fresh Tomatoes', category: 'Grocery', price: 30, unit: '500 g', icon: '🍅' },
  { id: 2, name: 'Farm Fresh Milk', category: 'Grocery', price: 32, unit: '500 ml', icon: '🥛' },
  { id: 3, name: 'Classic Burger', category: 'Food', price: 99, unit: '1 piece', icon: '🍔' },
  { id: 4, name: 'Wireless Earbuds', category: 'Electronics', price: 599, unit: '1 unit', icon: '🎧' },
  { id: 5, name: 'Cotton T-Shirt', category: 'Fashion', price: 299, unit: '1 piece', icon: '👕' },
  { id: 6, name: 'Face Care Cream', category: 'Beauty', price: 149, unit: '50 g', icon: '🧴' },
]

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
  const [page, setPage] = useState<Page>('Home')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [cart, setCart] = useState<Record<number, number>>({})
  const [orders, setOrders] = useState<Order[]>([])
  const [customer, setCustomer] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [message, setMessage] = useState('')

  const filteredProducts = useMemo(() => products.filter((p) => {
    const matchCategory = category === 'All' || p.category === category
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    return matchCategory && matchSearch
  }), [category, search])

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

  function openCategory(name: string) {
    setCategory(name)
    setSearch('')
    setPage('Categories')
  }

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cartCount) return

    const order: Order = {
      id: `XZ${Date.now().toString().slice(-8)}`,
      items: cartItems.map((p) => ({
        name: p.name,
        quantity: cart[p.id],
        price: p.price,
      })),
      total,
      customer,
      phone,
      address,
      date: new Date().toLocaleString(),
    }

    setOrders((old) => [order, ...old])
    setCart({})
    setMessage(`Demo order ${order.id} successfully created!`)
    setPage('Orders')
  }

  function ProductGrid() {
    return (
      <div className="product-grid">
        {filteredProducts.map((p) => (
          <article className="product-card" key={p.id}>
            <div className="product-picture">
              <span className="product-emoji">{p.icon}</span>
            </div>
            <div className="product-details">
              <strong>{p.name}</strong>
              <small>{p.unit}</small>
              <div className="product-buy-row">
                <b>₹{p.price}</b>
                <button onClick={() => add(p.id)}>
                  {cart[p.id] ? `+ ${cart[p.id]}` : 'ADD +'}
                </button>
              </div>
            </div>
          </article>
        ))}
        {filteredProducts.length === 0 && (
          <p className="empty-state">No products found. Try another search.</p>
        )}
      </div>
    )
  }

  return (
    <main className="xz-app">
      <header className="top-header">
        <div className="brand-row">
          <div className="brand-mark">XZ</div>
          <div className="brand-name">XZ <span>SUPER APP</span></div>
          <button className="profile-button" onClick={() => setPage('Account')}>👤</button>
        </div>
        <div className="location-block">
          <span className="location-icon">📍</span>
          <div><small>DELIVER TO</small><strong>Banda ⌄</strong></div>
        </div>
        <label className="search-box">
          <span>🔎</span>
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              if (page !== 'Home' && page !== 'Categories') setPage('Home')
            }}
            onFocus={() => {
              if (page !== 'Home' && page !== 'Categories') setPage('Home')
            }}
            placeholder="Search products, stores and more"
            aria-label="Search products"
          />
          {search && <button className="clear-search" onClick={() => setSearch('')}>✕</button>}
        </label>
      </header>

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
            <button onClick={() => openCategory('Food')}><span>🍽️</span><strong>Food & meals</strong><small>Local favourites</small></button>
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
            <div><h2>{category === 'All' ? 'All products' : category}</h2><p>Available sample products</p></div>
            <button className="text-action" onClick={() => setCategory('All')}>Show all</button>
          </div>
          <ProductGrid />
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
            <label>Customer name<input required value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Your full name" /></label>
            <label>Mobile number<input required type="tel" pattern="[0-9]{10}" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10 digit mobile number" /></label>
            <label>Delivery address<textarea required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House number, street, area, city" rows={3} /></label>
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
        <section className="content-section page-panel">
          <h2>My Account</h2>
          <div className="account-card"><span>👤</span><strong>{customer || 'Customer'}</strong><small>{phone || 'Mobile number not added'}</small></div>
          <button className="account-action" onClick={() => setPage('Orders')}>📦 &nbsp; My Orders <span>›</span></button>
          <button className="account-action" onClick={() => setPage('Cart')}>🛒 &nbsp; My Cart ({cartCount}) <span>›</span></button>
          <button className="account-action" onClick={() => { setCustomer(''); setPhone(''); setAddress(''); setMessage('Profile form cleared.') }}>✏️ &nbsp; Clear demo profile <span>›</span></button>
          <p className="demo-note">Customer login and OTP verification are not connected yet.</p>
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
          <button key={tab.name} className={page === tab.name || (tab.name === 'Cart' && page === 'Checkout') ? 'active' : ''} onClick={() => { setMessage(''); setPage(tab.name) }}>
            <span>{tab.icon}</span>
            <small>{tab.name}{tab.name === 'Cart' && cartCount > 0 ? ` (${cartCount})` : ''}</small>
          </button>
        ))}
      </nav>
    </main>
  )
}

export default App
