import { useEffect, useState } from 'react';
import { request, token, saveToken, clearToken, apiUrl, uploadFile } from './services/api';

type Page = 'home' | 'store' | 'products' | 'stock' | 'training' | 'help' | 'settings';

export default function App() {
  const [logged, setLogged] = useState(!!token());
  const [page, setPage] = useState<Page>('home');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [debugOtp, setDebugOtp] = useState('');
  const [seller, setSeller] = useState<any>(null);
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState(apiUrl());

  const [storeForm, setStoreForm] = useState({
    name: '', description: '', phone: '', address: ''
  });

  const [product, setProduct] = useState({
    name: '', description: '', category_id: '',
    sku: '', unit: 'piece', price: '', image_url: ''
  });

  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [productImagePreview, setProductImagePreview] = useState("");


  const [stock, setStock] = useState({
    product_id: '', stock_quantity: ''
  });

  const [answer, setAnswer] = useState('');
  const [quizPassed, setQuizPassed] = useState(
    localStorage.getItem('xz_seller_quiz') === 'passed'
  );

  async function run(fn: () => Promise<any>, success = '') {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await fn();
      if (success) setMessage(success);
      return result;
    } catch (e: any) {
      setError(e.message || 'Request failed');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    const me = await request('/api/seller/me');
    setSeller(me);
    const s = await request('/api/seller/store');
    setStore(s);
    const p = await request('/api/seller/products');
    setProducts(Array.isArray(p) ? p : (p.products || p.items || []));
  }

  useEffect(() => {
    if (logged) run(refresh);
  }, [logged]);

  async function sendOtp() {
    const r = await run(() => request('/api/auth/otp/request', {
      method: 'POST',
      auth: false,
      body: { phone }
    }));
    if (r) {
      setDebugOtp(r.debug_otp ? String(r.debug_otp) : '');
      setMessage(r.debug_otp
        ? 'Development OTP neeche diya gaya hai.'
        : 'OTP request bhej di gayi. SMS check karein.');
    }
  }

  async function verifyOtp() {
    const r = await run(() => request('/api/seller/auth/otp/verify', {
      method: 'POST',
      auth: false,
      body: { phone, otp }
    }));
    if (r?.access_token) {
      saveToken(r.access_token);
      setLogged(true);
      setMessage('Seller login successful.');
    }
  }

  async function saveStore() {
    const r = await run(() => request('/api/seller/store', {
      method: store ? 'PATCH' : 'POST',
      body: storeForm
    }), 'Store request submit ho gayi.');
    if (r) await run(refresh);
  }


  function selectProductImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setProductImageFile(file);
    setError("");
    const reader = new FileReader();
    reader.onload = () => setProductImagePreview(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function addProduct() {
    let uploadedImageUrl = product.image_url || undefined;

    if (productImageFile) {
      const formData = new FormData();
      formData.append("file", productImageFile);
      const uploaded = await run(
        () => uploadFile("/api/seller/products/image-upload", formData),
        "Product image uploaded."
      );
      if (!uploaded?.image_url) return;
      uploadedImageUrl = uploaded.image_url;
    }

    const payload = {
      name: product.name,
      description: product.description,
      category_id: Number(product.category_id),
      sku: product.sku || undefined,
      unit: product.unit,
      price_paise: Math.round(Number(product.price) * 100),
      image_url: uploadedImageUrl
    };

    const r = await run(() => request('/api/seller/products', {
      method: 'POST',
      body: payload
    }), 'Product request submit ho gayi.');
    if (r) await run(refresh);
  }

  async function updateStock() {
    const r = await run(() => request(
      `/api/seller/products/${Number(stock.product_id)}/inventory`,
      {
        method: 'PUT',
        body: { stock_quantity: Number(stock.stock_quantity) }
      }
    ), 'Stock update successful.');
    if (r) await run(refresh);
  }

  function signOut() {
    clearToken();
    setLogged(false);
    setSeller(null);
    setStore(null);
    setProducts([]);
    setPage('home');
  }

  if (!logged) return <main className="login">
    <section className="login-card">
      <div className="logo">🛒</div>
      <h1>XZ <span>SELLER</span></h1>
      <p className="orange">हर ज़रूरत, एक ही जगह!</p>
      <h2>Seller Partner Login</h2>
      <label>Mobile Number</label>
      <input value={phone} maxLength={10} inputMode="numeric"
        placeholder="10 digit mobile number"
        onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}/>
      <button disabled={busy || phone.length !== 10} onClick={sendOtp}>
        OTP भेजें
      </button>
      {debugOtp && <p className="debug">Development OTP: <b>{debugOtp}</b></p>}
      <label>OTP</label>
      <input value={otp} maxLength={6} inputMode="numeric"
        placeholder="6 digit OTP"
        onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}/>
      <button className="orange-button" disabled={busy || otp.length !== 6}
        onClick={verifyOtp}>Verify OTP & Login</button>
      <p className="muted">नया Seller account Registration और Owner approval के बाद सक्रिय होगा।</p>
      <Notice error={error} message={message}/>
    </section>
  </main>;

  const menu: {id: Page; label: string; icon: string}[] = [
    {id:'home',label:'Home',icon:'⌂'},
    {id:'store',label:'Store',icon:'▣'},
    {id:'products',label:'Products',icon:'▤'},
    {id:'stock',label:'Stock',icon:'▦'},
    {id:'training',label:'Training',icon:'▣'},
    {id:'help',label:'Help',icon:'?'},
    {id:'settings',label:'Settings',icon:'⚙'}
  ];

  return <div className="app">
    <header className="header">
      <div className="logo small">🛒</div>
      <div><b>XZ SELLER PARTNER</b><small>Seller Dashboard</small></div>
      <button className="logout" onClick={signOut}>Logout</button>
    </header>

    <main className="content">
      <Notice error={error} message={message}/>
      {busy && <p className="muted">Please wait...</p>}

      {page === 'home' && <>
        <h2>Namaste{seller?.full_name ? `, ${seller.full_name}` : ''}!</h2>
        <p className="muted">आपका Seller Dashboard</p>
        <div className="stats">
          <div className="panel"><b className="big">{products.length}</b><p>Products</p></div>
          <div className="panel"><b className="big">{store?.status || 'Not Created'}</b><p>Store Status</p></div>
        </div>
        <section className="panel">
          <h3>आज के जरूरी काम</h3>
          <p>1. Store details सही भरें।</p>
          <p>2. Product और Category जानकारी जोड़ें।</p>
          <p>3. Stock quantity अपडेट रखें।</p>
          <p>4. Approval status चेक करें।</p>
        </section>
        <section className="panel">
          <h3>Orders & Earnings</h3>
          <span className="coming">COMING SOON</span>
          <p className="muted">इनके Backend APIs अभी तैयार नहीं हैं।</p>
        </section>
      </>}

      {page === 'store' && <>
        <h2>My Store</h2>
        <section className="panel">
          <p>Current Status: <b>{store?.status || 'Not Created'}</b></p>
          <label>Store Name</label>
          <input value={storeForm.name} onChange={e=>setStoreForm({...storeForm,name:e.target.value})}/>
          <label>Description</label>
          <textarea value={storeForm.description} onChange={e=>setStoreForm({...storeForm,description:e.target.value})}/>
          <label>Store Phone</label>
          <input value={storeForm.phone} onChange={e=>setStoreForm({...storeForm,phone:e.target.value})}/>
          <label>Store Address</label>
          <textarea value={storeForm.address} onChange={e=>setStoreForm({...storeForm,address:e.target.value})}/>
          <button disabled={busy} onClick={saveStore}>Save Store</button>
          <p className="muted">Store approval Owner द्वारा किया जाएगा।</p>
        </section>
      </>}

      {page === 'products' && <>
        <h2>Products</h2>
        <section className="panel">
          <h3>Add Product</h3>
          <label>Product Name</label>
          <input value={product.name} onChange={e=>setProduct({...product,name:e.target.value})}/>
          <label>Description</label>
          <textarea value={product.description} onChange={e=>setProduct({...product,description:e.target.value})}/>
          <label>Category ID</label>
          <input inputMode="numeric" value={product.category_id} onChange={e=>setProduct({...product,category_id:e.target.value})}/>
          <label>SKU</label>
          <input value={product.sku} onChange={e=>setProduct({...product,sku:e.target.value})}/>
          <label>Unit</label>
          <input value={product.unit} onChange={e=>setProduct({...product,unit:e.target.value})}/>
          <label>Price (₹)</label>
          <input inputMode="decimal" value={product.price} onChange={e=>setProduct({...product,price:e.target.value})}/>
          <label>Product Photo - Camera</label>
          <input type="file" accept="image/*" capture="environment"
            onChange={e=>selectProductImage(e.target.files?.[0])}/>
          <label>Choose from Gallery</label>
          <input type="file" accept="image/*"
            onChange={e=>selectProductImage(e.target.files?.[0])}/>
          {productImagePreview && <img src={productImagePreview}
            alt="Product preview"
            style={{width:"100%",maxWidth:"220px",maxHeight:"220px",objectFit:"contain",borderRadius:"12px"}}/>}
          <p className="muted">Photo server par JPEG format mein compress hogi.</p>
          <label>Image URL (optional)</label>
          <input value={product.image_url}
            onChange={e=>setProduct({...product,image_url:e.target.value})}/>
          <button disabled={busy || !product.name || !product.category_id || !product.price}
            onClick={addProduct}>Submit Product</button>
          <p className="muted">Gallery upload integration अभी बाकी है।</p>
        </section>
        <h3>My Products ({products.length})</h3>
        {products.map((p:any)=><section className="panel" key={p.id}>
          {p.image_url && <img src={p.image_url} alt="Product"
            loading="lazy"
            style={{width:"100%",maxWidth:"180px",height:"130px",objectFit:"contain",borderRadius:"10px"}}/>}
          <b>{p.name}</b><p>₹{(Number(p.price_paise || 0)/100).toFixed(2)}</p>
          <small>ID: {p.id} · {p.status || 'Status unavailable'}</small>
        </section>)}
        {!products.length && <p className="muted">Backend में कोई Product record नहीं मिला।</p>}
      </>}

      {page === 'stock' && <>
        <h2>Inventory / Stock</h2>
        <section className="panel">
          <label>Product ID</label>
          <input inputMode="numeric" value={stock.product_id}
            onChange={e=>setStock({...stock,product_id:e.target.value})}/>
          <label>New Stock Quantity</label>
          <input inputMode="numeric" value={stock.stock_quantity}
            onChange={e=>setStock({...stock,stock_quantity:e.target.value})}/>
          <button disabled={busy || !stock.product_id || stock.stock_quantity === ''}
            onClick={updateStock}>Update Stock</button>
        </section>
      </>}

      {page === 'training' && <>
        <h2>Seller Training</h2>
        <section className="panel">
          <h3>Lesson 1: Seller की जिम्मेदारी</h3>
          <ol>
            <li>Store की सही जानकारी दें।</li>
            <li>Product का सही नाम और विवरण लिखें।</li>
            <li>सही कीमत और उपलब्ध Stock रखें।</li>
            <li>Order मिलने पर समय पर तैयारी करें।</li>
            <li>Customer से सम्मानपूर्वक व्यवहार करें।</li>
            <li>गलत Product listing न करें।</li>
          </ol>
          <h3>Question & Answer</h3>
          <p><b>प्रश्न:</b> Stock खत्म होने पर क्या करें?</p>
          <p><b>उत्तर:</b> Inventory में सही quantity अपडेट करें।</p>
          <p><b>प्रश्न:</b> Product कब दिखाई देगा?</p>
          <p><b>उत्तर:</b> आवश्यक Store और Product approval के बाद।</p>
        </section>
        <section className="panel">
          <h3>MCQ Quiz</h3>
          <p>Stock खत्म होने पर Seller को क्या करना चाहिए?</p>
          {[
            'Stock quantity update करना',
            'गलत stock दिखाना',
            'Customer से छिपाना',
            'बिना जांच order लेना'
          ].map((v,i)=><label className="option" key={i}>
            <input type="radio" name="quiz" checked={answer===v}
              onChange={()=>setAnswer(v)}/>{i+1}. {v}
          </label>)}
          <button disabled={!answer} onClick={()=>{
            if(answer === 'Stock quantity update करना') {
              setQuizPassed(true);
              localStorage.setItem('xz_seller_quiz','passed');
              setMessage('सही जवाब! Lesson पूरा हुआ।');
            } else setMessage('जवाब गलत है। फिर कोशिश करें।');
          }}>Submit Answer</button>
          <p>Lesson Status: {quizPassed ? 'Completed' : 'Pending'}</p>
        </section>
        <section className="panel">
          <h3>Training Videos</h3>
          <span className="coming">VIDEO MODULE COMING SOON</span>
        </section>
      </>}

      {page === 'help' && <>
        <h2>Help & Support</h2>
        <section className="panel">
          Support ticket सुविधा अगले चरण में Backend के साथ जोड़ी जाएगी।
          <p><span className="coming">COMING SOON</span></p>
        </section>
      </>}

      {page === 'settings' && <>
        <h2>Settings</h2>
        <section className="panel">
          <label>Backend API URL</label>
          <input value={url} onChange={e=>setUrl(e.target.value)}/>
          <button onClick={()=>{
            localStorage.setItem('xz_seller_api',url.replace(/\/+$/,''));
            setMessage('API URL saved.');
          }}>Save API URL</button>
          <button className="secondary" onClick={()=>run(refresh)}>Refresh Data</button>
          <p className="muted">Production में hosted HTTPS URL आवश्यक है।</p>
        </section>
      </>}
    </main>

    <nav className="nav">
      {menu.map(n=><button key={n.id}
        className={page===n.id?'selected':''}
        onClick={()=>{setPage(n.id);setError('');setMessage('');}}>
        <span>{n.icon}</span>{n.label}
      </button>)}
    </nav>
  </div>;
}

function Notice({error,message}:{error:string;message:string}) {
  return <>
    {error && <div className="notice error">{error}</div>}
    {message && <div className="notice success">{message}</div>}
  </>;
}
