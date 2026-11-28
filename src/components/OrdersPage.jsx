import { useEffect, useState } from 'react';
import { api } from '../services/api';

const STATUSES = ['Pending', 'Preparing', 'Served', 'Paid'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState([]);
  const [error, setError] = useState('');

  const loadData = async (filter = statusFilter) => {
    const [orderList, items] = await Promise.all([
      api.orders.getAll(filter ? { status: filter } : {}),
      api.menuItems.getAll({ isAvailable: true }),
    ]);
    setOrders(orderList);
    setMenuItems(items);
    if (items.length && !selectedItemId) setSelectedItemId(String(items[0].menuItemId));
  };

  useEffect(() => { loadData(); }, []);

  const addToCart = () => {
    const item = menuItems.find((m) => m.menuItemId === Number(selectedItemId));
    if (!item || quantity < 1) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.menuItemId);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === item.menuItemId ? { ...c, quantity: c.quantity + Number(quantity) } : c
        );
      }
      return [...prev, { menuItemId: item.menuItemId, name: item.name, quantity: Number(quantity), unitPrice: item.price }];
    });
    setQuantity(1);
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((c) => c.menuItemId !== id));

  const submitOrder = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.orders.create({ customerName, items: cart });
      setCustomerName('');
      setCart([]);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to place order.');
    }
  };

  const updateStatus = async (id, nextStatus) => {
    await api.orders.updateStatus(id, nextStatus);
    loadData();
  };

  const deleteOrder = async (id) => {
    if (!window.confirm(`Delete Order #${id}?`)) return;
    await api.orders.remove(id);
    loadData();
  };

  const cartTotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <div className="page">
      <h2>Orders &amp; Kitchen Queue</h2>
      {error && <div className="alert error">{error}</div>}
      <form onSubmit={submitOrder} className="card form-stack">
        <h3>Create New Order</h3>
        <div className="inline-form">
          <input
            type="text"
            placeholder="Customer Name or Table #"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <select value={selectedItemId} onChange={(e) => setSelectedItemId(e.target.value)}>
            {menuItems.map((m) => (
              <option key={m.menuItemId} value={m.menuItemId}>
                {m.name} - PHP {Number(m.price).toFixed(2)} (Stock: {m.stockQty})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            style={{ maxWidth: '90px' }}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
          <button type="button" className="btn" onClick={addToCart}>+ Add Line</button>
        </div>
        {cart.length > 0 && (
          <div className="cart-box">
            {cart.map((c) => (
              <div key={c.menuItemId} className="cart-row">
                <span>{c.quantity}x {c.name}</span>
                <span>
                  &#8369;{(c.unitPrice * c.quantity).toFixed(2)}{' '}
                  <button type="button" className="btn small danger" onClick={() => removeFromCart(c.menuItemId)}>x</button>
                </span>
              </div>
            ))}
            <div className="cart-total">
              <strong>Total: &#8369;{cartTotal.toFixed(2)}</strong>
              <button type="submit" className="btn primary">Place Order</button>
            </div>
          </div>
        )}
      </form>
      <div className="card inline-form">
        <label>Filter by Status:</label>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            loadData(e.target.value);
          }}
        >
          <option value="">All Orders</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer / Table</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.orderId}>
                <td><strong>#{order.orderId}</strong></td>
                <td>{order.customerName}</td>
                <td>{order.items.map((i, idx) => <div key={idx}>{i.quantity}x {i.name}</div>)}</td>
                <td><strong>&#8369;{Number(order.totalAmount).toFixed(2)}</strong></td>
                <td>
                  <select value={order.status} onChange={(e) => updateStatus(order.orderId, e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  <button className="btn small danger" onClick={() => deleteOrder(order.orderId)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
