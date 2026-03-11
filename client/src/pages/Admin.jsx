import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { toast } from 'react-toastify';
import { FiEdit, FiTrash2, FiPlus, FiX } from 'react-icons/fi';
import './Admin.css';

const Admin = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'men',
    sizes: '',
    colors: '',
    stock: '',
  });
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      toast.error('Access denied! Admins only.');
      navigate('/');
      return;
    }
    fetchProducts();
  }, [user, navigate]);

  const fetchProducts = async () => {
    try {
      const res = await API.get('/api/products');
      setProducts(res.data);
    } catch (err) {
      toast.error('Failed to fetch products');
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      category: 'men',
      sizes: '',
      colors: '',
      stock: '',
    });
    setImage(null);
    setEditId(null);
    setShowForm(false);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('price', formData.price);
    data.append('category', formData.category);
    data.append('sizes', formData.sizes);
    data.append('colors', formData.colors);
    data.append('stock', formData.stock);
    if (image) data.append('image', image);

    try {
      if (editId) {
        await API.put(`/api/products/${editId}`, data);
        toast.success('Product updated!');
      } else {
        await API.post('/api/products', data);
        toast.success('Product created!');
      }
      resetForm();
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    }
    setSubmitting(false);
  };

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      sizes: product.sizes?.join(',') || '',
      colors: product.colors?.join(',') || '',
      stock: product.stock,
    });
    setEditId(product._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/api/products/${id}`);
      toast.success('Product deleted!');
      fetchProducts();
    } catch (err) {
      toast.error('Failed to delete product');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>👑 Admin Dashboard</h1>
        <button className="add-btn" onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? <><FiX /> Cancel</> : <><FiPlus /> Add Product</>}
        </button>
      </div>

      {showForm && (
        <form className="admin-form" onSubmit={handleSubmit}>
          <h2>{editId ? '✏️ Edit Product' : '➕ Add New Product'}</h2>

          <div className="form-grid">
            <div className="form-group">
              <label>Product Name</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>Price (₹)</label>
              <input type="number" name="price" value={formData.price} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select name="category" value={formData.category} onChange={handleChange}>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="unisex">Unisex</option>
              </select>
            </div>

            <div className="form-group">
              <label>Stock</label>
              <input type="number" name="stock" value={formData.stock} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>Sizes (comma separated)</label>
              <input type="text" name="sizes" value={formData.sizes} onChange={handleChange} placeholder="S,M,L,XL" />
            </div>

            <div className="form-group">
              <label>Colors (comma separated)</label>
              <input type="text" name="colors" value={formData.colors} onChange={handleChange} placeholder="red,blue,black" />
            </div>

            <div className="form-group full-width">
              <label>Description</label>
              <textarea name="description" value={formData.description} onChange={handleChange} rows="3" required />
            </div>

            <div className="form-group full-width">
              <label>Product Image</label>
              <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={submitting}>
            {submitting ? 'Saving...' : editId ? 'Update Product' : 'Create Product'}
          </button>
        </form>
      )}

      <div className="admin-stats">
        <div className="stat-card">
          <h3>{products.length}</h3>
          <p>Total Products</p>
        </div>
        <div className="stat-card">
          <h3>{products.filter(p => p.category === 'men').length}</h3>
          <p>Men's Products</p>
        </div>
        <div className="stat-card">
          <h3>{products.filter(p => p.category === 'women').length}</h3>
          <p>Women's Products</p>
        </div>
        <div className="stat-card">
          <h3>{products.filter(p => p.stock === 0).length}</h3>
          <p>Out of Stock</p>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Price</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product._id}>
                <td><img src={product.image} alt={product.name} className="table-img" /></td>
                <td>{product.name}</td>
                <td>₹{product.price}</td>
                <td className="capitalize">{product.category}</td>
                <td>{product.stock}</td>
                <td className="action-btns">
                  <button className="edit-btn" onClick={() => handleEdit(product)}><FiEdit /></button>
                  <button className="delete-btn" onClick={() => handleDelete(product._id, product.name)}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Admin;