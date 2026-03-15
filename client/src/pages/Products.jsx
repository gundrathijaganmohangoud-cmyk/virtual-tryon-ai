import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../api/axios';
import './Products.css';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('default');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const navigate = useNavigate();
  const location = useLocation();

  const categories = ['all', 't-shirt', 'shirt', 'kurta', 'jacket', 'hoodie', 'sweatshirt'];

  useEffect(() => {
    fetchProducts();
    const params = new URLSearchParams(location.search);
    const cat = params.get('category');
    if (cat) setSelectedCategory(cat);
  }, [location.search]);

  const fetchProducts = async () => {
    try {
      const res = await API.get('/api/products');
      setProducts(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const filteredProducts = products
    .filter(p => selectedCategory === 'all' || p.category?.toLowerCase() === selectedCategory)
    .sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

  return (
    <div className="products-page">

      {/* Page Header */}
      <div className="products-header">
        <div className="products-header-inner">
          <div>
            <h1>All Products</h1>
            <p className="products-count">{filteredProducts.length} items</p>
          </div>
          <div className="products-controls">
            <select
              className="sort-select"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
            >
              <option value="default">Sort: Recommended</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      <div className="products-layout">

        {/* Sidebar Filters */}
        <aside className="products-sidebar">
          <div className="filter-section">
            <h3>Categories</h3>
            {categories.map(cat => (
              <label key={cat} className="filter-option">
                <input
                  type="radio"
                  name="category"
                  checked={selectedCategory === cat}
                  onChange={() => setSelectedCategory(cat)}
                />
                <span className="filter-label">
                  {cat === 'all' ? 'All Products' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </span>
              </label>
            ))}
          </div>

          <div className="filter-section">
            <h3>Price Range</h3>
            {['Under ₹500', '₹500 - ₹1000', '₹1000 - ₹2000', 'Above ₹2000'].map(range => (
              <label key={range} className="filter-option">
                <input type="checkbox" />
                <span className="filter-label">{range}</span>
              </label>
            ))}
          </div>

          <div className="filter-section">
            <h3>Sizes</h3>
            <div className="size-filters">
              {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(size => (
                <button key={size} className="size-filter-btn">{size}</button>
              ))}
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="products-main">
          {loading ? (
            <div className="page-loading">
              <div className="spinner" />
              <p>Loading products...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="no-products">
              <span>😔</span>
              <p>No products found</p>
              <button onClick={() => setSelectedCategory('all')}>Clear Filters</button>
            </div>
          ) : (
            <div className="products-grid-main">
              {filteredProducts.map(product => (
                <div
                  key={product._id}
                  className="product-card"
                  onClick={() => navigate(`/products/${product._id}`)}
                >
                  <div className="product-card-img">
                    <img src={product.image} alt={product.name} />
                    <div className="product-card-overlay">
                      <button className="quick-view-btn" onClick={e => {
                        e.stopPropagation();
                        navigate(`/products/${product._id}`);
                      }}>Quick View</button>
                    </div>
                    <span className="product-badge">NEW</span>
                    {product.stock < 5 && product.stock > 0 && (
                      <span className="product-badge-low">Only {product.stock} left!</span>
                    )}
                  </div>
                  <div className="product-card-info">
                    <p className="product-card-brand">FitAI</p>
                    <p className="product-card-name">{product.name}</p>
                    <div className="product-card-price">
                      <span className="price-current">₹{product.price}</span>
                      <span className="price-original">₹{Math.round(product.price * 1.4)}</span>
                      <span className="price-discount">29% OFF</span>
                    </div>
                    <p className="product-card-rating">⭐ 4.5 <span>(128)</span></p>
                    <div className="product-card-sizes">
                      {product.sizes?.slice(0, 4).map(size => (
                        <span key={size} className="size-tag">{size}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Products;