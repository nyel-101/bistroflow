import { useEffect, useState } from 'react';
import { api } from '../services/api';

const emptyForm = { categoryId: 1, name: '', sku: '', price: '', stockQty: 20, isAvailable: true };

export default function MenuItemsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', categoryId: '' });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const loadData = async (activeFilters = filters) => {
    const [cats, menu] = await Promise.all([api.categories.getAll(), api.menuItems.getAll(activeFilters)]);
    setCategories(cats);
    setItems(menu);
  };

  useEffect(() => { loadData(); }, []);

  const handleFilterChange = (next) => {
    setFilters(next);
    loadData(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await api.menuItems.replace(editingId, form);
        setEditingId(null);
      } else {
        await api.menuItems.create(form);
      }
      setForm(emptyForm);
      loadData();
    } catch (err) {
      setError(err.message || 'Could not save menu item.');
    }
  };

  const toggleAvailability = async (item) => {
    await api.menuItems.update(item.menuItemId, { isAvailable: !item.isAvailable });
    loadData();
  };

  const handleEdit = (item) => {
    setEditingId(item.menuItemId);
    setForm({
      categoryId: item.categoryId,
      name: item.name,
      sku: item.sku,
      price: item.price,
      stockQty: item.stockQty,
      isAvailable: item.isAvailable,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this menu item?')) return;
    await api.menuItems.remove(id);
    loadData();
  };

  const getCategoryName = (id) => categories.find((c) => c.categoryId === id)?.name || 'Uncategorized';

  return (
    <div className="page">
      <h2>Food &amp; Beverage Menu Items</h2>
      {error && <div className="alert error">{error}</div>}
      <form onSubmit={handleSubmit} className="card grid-form">
        <input
          type="text"
          placeholder="Item Name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          type="text"
          placeholder="SKU (e.g., BEV-003)"
          required
          value={form.sku}
          onChange={(e) => setForm({ ...form, sku: e.target.value })}
        />
        <select
          value={form.categoryId}
          onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
        >
          {categories.map((c) => (
            <option key={c.categoryId} value={c.categoryId}>{c.name}</option>
          ))}
        </select>
        <input
          type="number"
          step="0.01"
          min="1"
          placeholder="Price (PHP)"
          required
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
        />
        <input
          type="number"
          min="0"
          placeholder="Stock Qty"
          required
          value={form.stockQty}
          onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
        />
        <div className="actions">
          <button type="submit" className="btn primary">{editingId ? 'Save (PUT)' : 'Add (POST)'}</button>
          {editingId && (
            <button type="button" className="btn" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <div className="card inline-form">
        <input
          type="text"
          placeholder="Search by item name or SKU..."
          value={filters.search}
          onChange={(e) => handleFilterChange({ ...filters, search: e.target.value })}
        />
        <select
          value={filters.categoryId}
          onChange={(e) => handleFilterChange({ ...filters, categoryId: e.target.value })}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.categoryId} value={c.categoryId}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Item Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.menuItemId}>
                <td><code>{item.sku}</code></td>
                <td><strong>{item.name}</strong></td>
                <td>{getCategoryName(item.categoryId)}</td>
                <td>&#8369;{Number(item.price).toFixed(2)}</td>
                <td>{item.stockQty}</td>
                <td>
                  <button
                    className={`badge ${item.isAvailable ? 'ok' : 'muted'}`}
                    onClick={() => toggleAvailability(item)}
                  >
                    {item.isAvailable ? 'Available' : 'Sold Out'}
                  </button>
                </td>
                <td className="actions">
                  <button className="btn small" onClick={() => handleEdit(item)}>Edit</button>
                  <button className="btn small danger" onClick={() => handleDelete(item.menuItemId)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
