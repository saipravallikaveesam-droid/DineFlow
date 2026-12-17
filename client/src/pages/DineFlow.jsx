import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ArrowRight, Clock3, Download, Leaf, Minus, Plus, Printer, QrCode,
  Search, ShoppingBag, Star, Trash2, Users, X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const imageFallback = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0';

async function call(url, method = 'GET', data) {
  const response = await api({ url, method, data });
  return response.data;
}

function useLive(load) {
  useEffect(() => {
    load();
    const socket = io();
    socket.on('changed', load);
    return () => socket.close();
  }, []);
}

function Brand({ compact = false }) {
  return (
    <Link to="/" className={`brand ${compact ? 'brand-small' : ''}`}>
      <span className="brand-mark">D</span>
      <span>DineFlow</span>
    </Link>
  );
}

function Home() {
  const { user } = useAuth();
  const [menu, setMenu] = useState([]);
  const [qrToken] = useState(() => new URLSearchParams(window.location.search).get('qr') || '');
  const [qrTable, setQrTable] = useState(null);
  const [qrOrder, setQrOrder] = useState(null);
  const [qrError, setQrError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [vegetarian, setVegetarian] = useState('All');
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('dineflow-cart') || '[]'));
  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState('dine-in');
  const [table, setTable] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [reservation, setReservation] = useState({ name: '', email: '', phone: '', date: '', time: '', size: 2 });

  useEffect(() => {
    call('/menu').then(setMenu).catch(() => setMenu([]));
  }, []);

  useEffect(() => {
    if (!qrToken) return undefined;
    let active = true;
    call(`/qr/table/${encodeURIComponent(qrToken)}`)
      .then((tableInfo) => {
        if (!active) return;
        setQrTable(tableInfo);
        setTable(String(tableInfo.number));
        setOrderType('dine-in');
        setQrError('');
      })
      .catch((error) => {
        if (active) setQrError(error.response?.data?.message || 'Unable to verify this table QR code.');
      });
    return () => { active = false; };
  }, [qrToken]);

  useEffect(() => {
    if (!qrToken || !qrOrder?._id) return undefined;
    let active = true;
    const refreshStatus = async () => {
      try {
        const status = await call(`/qr/orders/${qrOrder._id}?token=${encodeURIComponent(qrToken)}`);
        if (active) {
          setQrOrder(status);
          setQrError('');
        }
      } catch (error) {
        if (active) setQrError(error.response?.data?.message || 'Unable to refresh your order status.');
      }
    };
    const socket = io();
    socket.on('changed', refreshStatus);
    const interval = window.setInterval(refreshStatus, 5000);
    return () => {
      active = false;
      socket.close();
      window.clearInterval(interval);
    };
  }, [qrToken, qrOrder?._id]);

  useEffect(() => localStorage.setItem('dineflow-cart', JSON.stringify(cart)), [cart]);

  const categories = ['All', ...new Set(menu.map((item) => item.category))];
  const filtered = menu.filter((item) =>
    (category === 'All' || item.category === category) &&
    (vegetarian === 'All' || (vegetarian === 'Veg' ? item.isVegetarian : !item.isVegetarian)) &&
    item.name.toLowerCase().includes(query.toLowerCase())
  );
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = +(subtotal * 0.05).toFixed(2);
  const service = +(subtotal * 0.05).toFixed(2);
  const total = +(subtotal + tax + service).toFixed(2);

  const updateCart = (item, change) => {
    setCart((current) => {
      const found = current.find((entry) => entry._id === item._id);
      if (!found) return change > 0 ? [...current, { ...item, qty: 1 }] : current;
      const qty = found.qty + change;
      return qty <= 0 ? current.filter((entry) => entry._id !== item._id) : current.map((entry) => entry._id === item._id ? { ...entry, qty } : entry);
    });
  };

  const placeOrder = async () => {
    if (!cart.length) return;
    if (qrToken && !qrTable) {
      setMessage(qrError || 'Verifying the table QR code. Please try again in a moment.');
      return;
    }
    if (!qrToken && !user) {
      setMessage('Please sign in to place an order.');
      setCartOpen(false);
      return;
    }
    try {
      const order = qrToken
        ? await call('/qr/orders', 'POST', {
          items: cart.map((item) => ({ id: item._id, qty: item.qty })),
          tableToken: qrToken,
          note,
        })
        : await call('/customer/orders', 'POST', {
          items: cart.map((item) => ({ id: item._id, qty: item.qty })),
          orderType,
          table: orderType === 'dine-in' ? table : undefined,
          note,
        });
      setCart([]);
      setNote('');
      setCartOpen(false);
      if (qrToken) setQrOrder(order);
      setMessage(`Order ${order.orderNumber} placed successfully.`);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to place order.');
    }
  };

  const reserve = async (event) => {
    event.preventDefault();
    try {
      const result = await call('/reservations', 'POST', reservation);
      setMessage(`Table reserved. Confirmation code: ${result.code}`);
      setReservation({ name: '', email: '', phone: '', date: '', time: '', size: 2 });
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to reserve a table.');
    }
  };

  return (
    <div className="public-site">
      <header className="public-nav">
        <Brand />
        <nav>
          <a href="#menu">Menu</a>
          <a href="#reservation">Reservations</a>
          <a href="#story">Our story</a>
        </nav>
        {user ? <Link className="nav-login" to="/dashboard">My dashboard</Link> : <Link className="nav-login" to="/login">Sign in</Link>}
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">A vibrant taste of Andhra</p>
          <h1>Andhra Special<br /><em>Meals</em></h1>
          <p>Steamed rice with a generous spread of Andhra curries, tangy pickles, crisp papad, a sweet, and a satisfying spicy finish.</p>
          <div className="hero-actions">
            <a className="primary-btn" href="#menu">Explore menu <ArrowRight size={18} /></a>
            <a className="text-btn" href="#reservation">Reserve a table</a>
          </div>
          <div className="hero-rating"><span><Star size={16} fill="currentColor" /> 4.9</span><small>from 1,200+ happy guests</small></div>
        </div>
        <div className="hero-image">
          <img src="https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Vegetarian_Andhra_Meal.jpg/1280px-Vegetarian_Andhra_Meal.jpg" alt="Andhra vegetarian meal with rice, curries, papad, pickles, and sweets" />
          <div className="fresh-card"><span><Leaf size={18} /></span><div><b>Traditional feast</b><small>Rice, curries &amp; more</small></div></div>
        </div>
      </section>

      {message && <div className="toast"><span>{message}</span><button onClick={() => setMessage('')}><X size={16} /></button></div>}
      {qrToken && <div className={`qr-order-banner ${qrError ? 'qr-order-error' : ''}`} role="status">
        {qrError
          ? <span>{qrError}</span>
          : <><b>{qrTable ? `Ordering at Table ${qrTable.number}` : 'Verifying table...'}</b>{qrOrder && <span>Order {qrOrder.orderNumber}: {qrOrder.status}</span>}</>}
      </div>}

      <section className="menu-section" id="menu">
        <div className="section-heading">
          <div><p className="eyebrow">Curated for every craving</p><h2>Our menu</h2></div>
          <div className="menu-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search dishes" /></div>
        </div>
        <div className="filter-row">
          {categories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}
          <div className="veg-filter">
            {['All', 'Veg', 'Non-veg'].map((item) => <button key={item} className={vegetarian === item ? 'active' : ''} onClick={() => setVegetarian(item)}>{item}</button>)}
          </div>
        </div>
        <div className="dish-grid">
          {filtered.map((item) => {
            const inCart = cart.find((entry) => entry._id === item._id);
            return (
              <article className="dish-card" key={item._id}>
                <div className="dish-image">
                  <img src={item.image || imageFallback} alt={item.name} onError={(event) => { event.currentTarget.src = imageFallback; }} />
                  {item.isVegetarian && <span className="veg-badge"><Leaf size={13} /> Veg</span>}
                </div>
                <div className="dish-body">
                  <div className="dish-title"><h3>{item.name}</h3><b>₹{item.price}</b></div>
                  <p>{item.description}</p>
                  {inCart ? (
                    <div className="quantity-control">
                      <button onClick={() => updateCart(item, -1)}><Minus size={15} /></button>
                      <span>{inCart.qty}</span>
                      <button onClick={() => updateCart(item, 1)}><Plus size={15} /></button>
                    </div>
                  ) : <button className="add-btn" onClick={() => updateCart(item, 1)}><Plus size={16} /> Add to order</button>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="reservation-section" id="reservation">
        <div className="reservation-copy">
          <p className="eyebrow">Join us at the table</p>
          <h2>Reserve your<br />perfect evening</h2>
          <p><Clock3 size={17} /> Open daily, 12:00 PM – 11:30 PM</p>
        </div>
        <form className="reservation-form" onSubmit={reserve}>
          <input required placeholder="Your name" value={reservation.name} onChange={(e) => setReservation({ ...reservation, name: e.target.value })} />
          <input required type="email" placeholder="Email address" value={reservation.email} onChange={(e) => setReservation({ ...reservation, email: e.target.value })} />
          <input required placeholder="Phone number" value={reservation.phone} onChange={(e) => setReservation({ ...reservation, phone: e.target.value })} />
          <input required type="date" value={reservation.date} onChange={(e) => setReservation({ ...reservation, date: e.target.value })} />
          <input required type="time" value={reservation.time} onChange={(e) => setReservation({ ...reservation, time: e.target.value })} />
          <select value={reservation.size} onChange={(e) => setReservation({ ...reservation, size: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((size) => <option key={size} value={size}>{size} guests</option>)}
          </select>
          <button className="primary-btn" type="submit">Find a table <ArrowRight size={17} /></button>
        </form>
      </section>

      <footer id="story">
        <Brand />
        <p>Thoughtful food. Warm moments. One memorable table.</p>
        <small className="photo-attribution">Andhra meal photo by <a href="https://commons.wikimedia.org/wiki/File:Vegetarian_Andhra_Meal.jpg" target="_blank" rel="noreferrer">PriyaBooks</a>, licensed under <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>.</small>
        <span>© 2026 DineFlow Restaurant</span>
      </footer>

      <button className="floating-cart" onClick={() => setCartOpen(true)}>
        <ShoppingBag size={20} /><span>{cart.reduce((sum, item) => sum + item.qty, 0)}</span>
      </button>

      {cartOpen && (
        <div className="cart-overlay" onMouseDown={(event) => event.target === event.currentTarget && setCartOpen(false)}>
          <aside className="cart-panel">
            <div className="cart-header"><div><p className="eyebrow">Your selection</p><h2>My order</h2></div><button onClick={() => setCartOpen(false)}><X size={20} /></button></div>
            {cart.length ? <>
              {qrToken ? <div className="qr-cart-table">{qrTable ? `Dine-in · Table ${qrTable.number}` : qrError || 'Verifying table...'}</div> : <>
                <div className="order-toggle">
                  <button className={orderType === 'dine-in' ? 'active' : ''} onClick={() => setOrderType('dine-in')}>Dine-in</button>
                  <button className={orderType === 'takeaway' ? 'active' : ''} onClick={() => setOrderType('takeaway')}>Takeaway</button>
                </div>
                {orderType === 'dine-in' && <input className="cart-input" type="number" min="1" placeholder="Table number" value={table} onChange={(e) => setTable(e.target.value)} />}
              </>}
              <div className="cart-items">
                {cart.map((item) => (
                  <div className="cart-item" key={item._id}>
                    <img src={item.image || imageFallback} alt="" onError={(e) => { e.currentTarget.src = imageFallback; }} />
                    <div><b>{item.name}</b><small>₹{item.price}</small><div className="mini-qty"><button onClick={() => updateCart(item, -1)}><Minus size={13} /></button><span>{item.qty}</span><button onClick={() => updateCart(item, 1)}><Plus size={13} /></button></div></div>
                    <button className="remove" onClick={() => setCart((current) => current.filter((entry) => entry._id !== item._id))}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
              <textarea className="cart-input" placeholder="Special instructions" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="bill-lines"><div><span>Subtotal</span><b>₹{subtotal.toFixed(2)}</b></div><div><span>Tax</span><b>₹{tax.toFixed(2)}</b></div><div><span>Service</span><b>₹{service.toFixed(2)}</b></div><div className="bill-total"><span>Total</span><b>₹{total.toFixed(2)}</b></div></div>
              <button className="checkout-btn" onClick={placeOrder}>Place order <ArrowRight size={18} /></button>
            </> : <div className="empty-cart"><ShoppingBag size={42} /><h3>Your cart is empty</h3><p>Explore the menu and add something delicious.</p></div>}
          </aside>
        </div>
      )}
    </div>
  );
}

function Staff() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState(user?.role === 'kitchen' ? 'kitchen' : user?.role === 'waiter' ? 'floor' : 'overview');
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [menu, setMenu] = useState([]);
  const [rows, setRows] = useState([]);
  const [resource, setResource] = useState('items');
  const [message, setMessage] = useState('');
  const [qrCode, setQrCode] = useState(null);

  const loadOperations = () => {
    Promise.all([call('/orders'), call('/tables'), call('/menu')]).then(([o, t, m]) => {
      setOrders(o); setTables(t); setMenu(m);
    }).catch(() => {});
  };

  useLive(loadOperations);

  useEffect(() => {
    if (tab === 'overview' || tab === 'management') call(`/admin/${resource}`).then(setRows).catch(() => setRows([]));
  }, [tab, resource]);

  const updateOrder = async (order, status) => {
    await call(`/orders/${order._id}`, 'PATCH', { status });
    setMessage(`Order ${order.orderNumber || order._id.slice(-6)} updated to ${status}`);
  };

  const showTableQr = async (table) => {
    try {
      const origin = encodeURIComponent(window.location.origin);
      const result = await call(`/admin/qr/${table.number}?origin=${origin}`);
      setQrCode({ number: table.number, ...result });
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to generate table QR code.');
    }
  };

  const downloadTableQr = () => {
    if (!qrCode) return;
    const link = document.createElement('a');
    link.href = qrCode.src;
    link.download = `dineflow-table-${qrCode.number}-qr.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const printTableQr = () => {
    if (!qrCode) return;
    const printWindow = window.open('', '_blank', 'width=600,height=720');
    if (!printWindow) {
      setMessage('Allow pop-ups to print the table QR code.');
      return;
    }

    const printDocument = printWindow.document;
    printDocument.open();
    printDocument.write('<!doctype html><html><head><title>DineFlow Table QR</title><style>body{font-family:Arial,sans-serif;text-align:center;padding:32px;color:#0f172a}img{width:360px;height:360px;max-width:90vw}h1{font-size:28px}p{color:#475569}</style></head><body></body></html>');
    printDocument.close();
    const heading = printDocument.createElement('h1');
    heading.textContent = `DineFlow · Table ${qrCode.number}`;
    const image = printDocument.createElement('img');
    image.src = qrCode.src;
    image.alt = `QR code for Table ${qrCode.number}`;
    const instruction = printDocument.createElement('p');
    instruction.textContent = 'Scan to browse the menu and order at this table.';
    printDocument.body.append(heading, image, instruction);
    image.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  };

  const adminRow = (row) => [
    row.name, row.category, row.price ? `₹${row.price}` : '', row.number ? `Table ${row.number}` : '',
    row.seats ? `${row.seats} seats` : '', row.quantity ? `${row.quantity} ${row.unit || ''}` : '',
    row.email, row.role, row.status, row.code, row.date, row.time,
  ].filter((value, index, all) => value && all.indexOf(value) === index).join(' · ');

  const subtotalRevenue = useMemo(() => orders.filter((order) => order.paid).reduce((sum, order) => sum + (order.total || 0), 0), [orders]);

  return (
    <div className="staff-shell">
      <aside className="staff-sidebar">
        <Brand compact />
        <nav>
          {user?.role === 'admin' && <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>Overview</button>}
          {(user?.role === 'admin' || user?.role === 'waiter') && <button className={tab === 'floor' ? 'active' : ''} onClick={() => setTab('floor')}>Floor & orders</button>}
          {(user?.role === 'admin' || user?.role === 'kitchen') && <button className={tab === 'kitchen' ? 'active' : ''} onClick={() => setTab('kitchen')}>Kitchen tickets</button>}
          {user?.role === 'admin' && <button className={tab === 'management' ? 'active' : ''} onClick={() => setTab('management')}>Management</button>}
        </nav>
        <button className="logout-btn" onClick={logout}>Sign out</button>
      </aside>
      <main className="staff-main">
        <header className="staff-header"><div><p>Restaurant operations</p><h1>{tab === 'overview' ? 'Good day' : tab === 'kitchen' ? 'Kitchen display' : tab === 'management' ? 'Management' : 'Dining floor'}</h1></div><div className="staff-user"><span>{user?.name?.charAt(0).toUpperCase()}</span><div><b>{user?.name}</b><small>{user?.role}</small></div></div></header>

        {message && <div className="staff-alert">{message}<button onClick={() => setMessage('')}><X size={15} /></button></div>}

        {tab === 'overview' && (
          <>
            <div className="stat-grid">
              <article><p>Active orders</p><h2>{orders.filter((order) => order.status !== 'Completed' && order.status !== 'Served').length}</h2><small>Live kitchen queue</small></article>
              <article><p>Completed orders</p><h2>{orders.filter((order) => order.status === 'Completed' || order.status === 'Served').length}</h2><small>Current session</small></article>
              <article><p>Occupied tables</p><h2>{tables.filter((table) => table.status === 'Occupied').length}</h2><small>{tables.length} tables total</small></article>
              <article><p>Paid revenue</p><h2>₹{subtotalRevenue.toLocaleString('en-IN')}</h2><small>Recorded payments</small></article>
            </div>
            <div className="staff-panel"><div className="panel-title"><h2>Latest orders</h2><span>{orders.length} orders</span></div>
              {orders.slice(0, 8).map((order) => <div className="operation-row" key={order._id}><div><b>{order.orderNumber || `DF-${order._id.slice(-6)}`}</b><small>{order.orderType || 'dine-in'} · Table {order.table || '—'}</small></div><div>{order.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}</div><span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span></div>)}
              {!orders.length && <p className="staff-empty">No orders yet.</p>}
            </div>
          </>
        )}

        {(tab === 'floor' || tab === 'kitchen') && (
          <div className="kitchen-layout">
            {tab === 'floor' && <section className="staff-panel table-panel"><div className="panel-title"><h2>Tables</h2><span>{tables.filter((table) => table.status === 'Free').length} available</span></div><div className="table-grid">{tables.map((table) => <button key={table._id} className={table.status === 'Free' ? 'free' : 'occupied'} onClick={async () => { await call(`/tables/${table.number}`, 'PATCH', { status: table.status === 'Free' ? 'Occupied' : 'Free' }); }}><Users size={18} /><b>{table.number}</b><small>{table.seats} seats · {table.status}</small></button>)}</div></section>}
            <section className="staff-panel tickets-panel"><div className="panel-title"><h2>{tab === 'kitchen' ? 'Kitchen tickets' : 'Order activity'}</h2><span>{orders.length} active</span></div>
              <div className="ticket-grid">{orders.map((order) => (
                <article className="ticket" key={order._id}>
                  <div className="ticket-head"><div><small>{order.orderNumber || `DF-${order._id.slice(-6)}`}</small><b>Table {order.table || 'Takeaway'}</b></div><span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span></div>
                  <div className="ticket-items">{order.items.map((item, index) => <div key={index}><b>{item.qty}×</b><span>{item.name}</span></div>)}</div>
                  {order.note && <p className="ticket-note">Note: {order.note}</p>}
                  {tab === 'kitchen' && <div className="ticket-actions">
                    {order.status === 'Pending' && <button onClick={() => updateOrder(order, 'Preparing')}>Start preparing</button>}
                    {order.status === 'Preparing' && <button onClick={() => updateOrder(order, 'Ready')}>Mark ready</button>}
                    {order.status === 'Ready' && <button onClick={() => updateOrder(order, 'Completed')}>Complete</button>}
                  </div>}
                </article>
              ))}</div>
              {!orders.length && <p className="staff-empty">No active tickets.</p>}
            </section>
          </div>
        )}

        {tab === 'management' && (
          <section className="staff-panel management-panel">
            <div className="management-tabs">{['items', 'tables', 'stock', 'users', 'reservations'].map((item) => <button key={item} className={resource === item ? 'active' : ''} onClick={() => setResource(item)}>{item}</button>)}</div>
            {resource !== 'reservations' && <form className="management-form" onSubmit={async (event) => {
              event.preventDefault();
              const data = Object.fromEntries(new FormData(event.currentTarget));
              if (resource === 'items') Object.assign(data, { price: Number(data.price), isVegetarian: data.isVegetarian === 'on', available: true });
              if (resource === 'tables') Object.assign(data, { number: Number(data.number), seats: Number(data.seats) });
              if (resource === 'stock') Object.assign(data, { quantity: Number(data.quantity), minimum: Number(data.minimum || 5) });
              try { await call(`/admin/${resource}`, 'POST', data); event.currentTarget.reset(); setRows(await call(`/admin/${resource}`)); setMessage(`${resource} added successfully`); } catch (error) { setMessage(error.response?.data?.message || 'Could not add record'); }
            }}>
              {resource === 'items' && <><input name="name" placeholder="Dish name" required /><input name="category" placeholder="Category" required /><input name="price" type="number" placeholder="Price" required /><input name="image" placeholder="Image URL" /><label><input name="isVegetarian" type="checkbox" defaultChecked /> Vegetarian</label></>}
              {resource === 'tables' && <><input name="number" type="number" placeholder="Table number" required /><input name="seats" type="number" placeholder="Seats" required /></>}
              {resource === 'stock' && <><input name="name" placeholder="Ingredient" required /><input name="quantity" type="number" placeholder="Quantity" required /><input name="unit" placeholder="Unit" /><input name="minimum" type="number" placeholder="Minimum level" /></>}
              {resource === 'users' && <><input name="name" placeholder="Staff name" required /><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><select name="role"><option value="waiter">Waiter</option><option value="kitchen">Kitchen</option><option value="admin">Administrator</option></select></>}
              <button type="submit">Add</button>
            </form>}
            <div className="management-list">{rows.map((row) => <div className="operation-row" key={row._id}><b>{adminRow(row)}</b><div className="management-actions">{resource === 'tables' && <button className="qr-action" onClick={() => showTableQr(row)}><QrCode size={15} /> QR code</button>}<button className="delete-row" onClick={async () => { await call(`/admin/${resource}/${row._id}`, 'DELETE'); setRows(await call(`/admin/${resource}`)); }}>Remove</button></div></div>)}</div>
            {!rows.length && <p className="staff-empty">No records found.</p>}
          </section>
        )}
      </main>
      {qrCode && <div className="qr-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setQrCode(null)}>
        <section className="qr-modal" role="dialog" aria-modal="true" aria-labelledby="table-qr-title">
          <div className="qr-modal-header"><div><p className="eyebrow">Table ordering</p><h2 id="table-qr-title">Table {qrCode.number} QR code</h2></div><button aria-label="Close QR code dialog" onClick={() => setQrCode(null)}><X size={20} /></button></div>
          <img className="qr-preview" src={qrCode.src} alt={`QR code for Table ${qrCode.number}`} />
          <p>Customers can scan this code with a phone camera to open the menu and order at this table.</p>
          <div className="qr-modal-actions"><button onClick={downloadTableQr}><Download size={16} /> Download</button><button onClick={printTableQr}><Printer size={16} /> Print</button></div>
        </section>
      </div>}
    </div>
  );
}

export { Home };
export default Staff;
