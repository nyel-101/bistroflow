import { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const loadCategories = async () => setCategories(await api.categories.getAll());
  useEffect(() => { loadCategories(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await api.categories.update(editingId, form);
        setEditingId(null);
      } else {
        await api.categories.create(form);
      }
      setForm({ name: '', description: '' });
      loadCategories();
    } catch (err) {
      setError(err.message || 'Action failed.');
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat.categoryId);
    setForm({ name: cat.name, description: cat.description });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    await api.categories.remove(id);
    loadCategories();
  };

  return (
    <div className="page">
      <h2>Menu Categories</h2>
      {error && <div className="alert error">{error}</div>}
      <form onSubmit={handleSubmit} className="card inline-form">
        <input
          type="text"
          placeholder="Category Name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          type="text"
          placeholder="Short description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button type="submit" className="btn primary">{editingId ? 'Update' : 'Add Category'}</button>
        {editingId && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setEditingId(null);
              setForm({ name: '', description: '' });
            }}
          >
            Cancel
          </button>
        )}
      </form>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.categoryId}>
                <td>#{cat.categoryId}</td>
                <td><strong>{cat.name}</strong></td>
                <td>{cat.description}</td>
                <td className="actions">
                  <button className="btn small" onClick={() => handleEdit(cat)}>Edit</button>
                  <button className="btn small danger" onClick={() => handleDelete(cat.categoryId)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
