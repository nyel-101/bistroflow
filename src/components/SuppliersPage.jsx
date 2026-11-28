import { useEffect, useState } from 'react';
import { api } from '../services/api';

const emptySupplier = { companyName: '', contactPerson: '', phone: '', email: '' };

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState(emptySupplier);
  const [editingId, setEditingId] = useState(null);

  const loadSuppliers = async () => setSuppliers(await api.suppliers.getAll());
  useEffect(() => { loadSuppliers(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api.suppliers.update(editingId, form);
      setEditingId(null);
    } else {
      await api.suppliers.create(form);
    }
    setForm(emptySupplier);
    loadSuppliers();
  };

  const handleEdit = (sup) => {
    setEditingId(sup.supplierId);
    setForm({
      companyName: sup.companyName,
      contactPerson: sup.contactPerson,
      phone: sup.phone,
      email: sup.email,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this supplier?')) return;
    await api.suppliers.remove(id);
    loadSuppliers();
  };

  return (
    <div className="page">
      <h2>F&amp;B Suppliers</h2>
      <form onSubmit={handleSubmit} className="card grid-form">
        <input
          type="text"
          placeholder="Company Name"
          required
          value={form.companyName}
          onChange={(e) => setForm({ ...form, companyName: e.target.value })}
        />
        <input
          type="text"
          placeholder="Contact Person"
          value={form.contactPerson}
          onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
        />
        <input
          type="text"
          placeholder="Phone Number"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <input
          type="email"
          placeholder="Email Address"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <div className="actions">
          <button type="submit" className="btn primary">{editingId ? 'Update Supplier' : 'Add Supplier'}</button>
          {editingId && (
            <button type="button" className="btn" onClick={() => { setEditingId(null); setForm(emptySupplier); }}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Company</th>
              <th>Contact Person</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.supplierId}>
                <td>#{s.supplierId}</td>
                <td><strong>{s.companyName}</strong></td>
                <td>{s.contactPerson}</td>
                <td>{s.phone}</td>
                <td>{s.email}</td>
                <td className="actions">
                  <button className="btn small" onClick={() => handleEdit(s)}>Edit</button>
                  <button className="btn small danger" onClick={() => handleDelete(s.supplierId)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
