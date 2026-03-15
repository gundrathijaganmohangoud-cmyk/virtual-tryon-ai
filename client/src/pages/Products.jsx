import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import './Products.css';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await API.get('/api/products');
      setProducts(res.data);
    } catch (err) {
      console.error('Error fetching products:', err);
    }
    setLoading(false);
  };

  const filtered = category === 'all'
    ? products
    : products.filter((p) => p.category === category);

  if (loading) {
    return (
      <div className="products-page">
        <div className="products-page__header">
          <h1>Our Collection</h1>
          <p>Explore the latest trends in fashion</p>
        </div>
        <div className="products-grid">
          {[...Array(8)].map((_, i) => (
            <div className="product-skeleton" key={i}>
              <div className="product-skeleton__img" />
              <div className="product-skeleton__text" />
              <div className="product-skeleton__text product-skeleton__text--short" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="products-page" id="products-page">
      <div className="products-page__header">
        <h1>Our Collection</h1>
        <p>Explore the latest trends in fashion</p>
      </div>

      <div className="filter-bar">
        {['all', 'men', 'women', 'unisex'].map((cat) => (
          <button
            key={cat}
            className={`filter-btn ${category === cat ? 'filter-btn--active' : ''}`}
            onClick={() => setCategory(cat)}
            id={`filter-${cat}`}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="no-products">No products found in this category.</p>
      ) : (
        <div className="products-grid">
          {filtered.map((product) => (
            <Link to={`/products/${product._id}`} key={product._id} className="product-card" id={`product-${product._id}`}>
              <div className="product-card__img-wrap">
                <img src={product.image} alt={product.name} />
                <span className="product-card__category">{product.category}</span>
              </div>
              <div className="product-card__info">
                <h3>{product.name}</h3>
                <p className="product-card__price">₹{product.price}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Products;