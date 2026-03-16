import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import './Home.css';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await API.get('/api/products');
        setProducts(res.data.slice(0, 8));
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchProducts();
  }, []);

  const categories = [
    { name: 'Men', emoji: '👔', color: '#e3f2fd', link: '/products?category=men' },
    { name: 'Women', emoji: '👗', color: '#fce4ec', link: '/products?category=women' },
    { name: 'Kids', emoji: '🧒', color: '#f3e5f5', link: '/products?category=kids' },
    { name: 'Kurtas', emoji: '🥻', color: '#fff8e1', link: '/products?category=kurta' },
    { name: 'Jackets', emoji: '🧥', color: '#e8f5e9', link: '/products?category=jacket' },
    { name: 'Try-On', emoji: '✨', color: '#fff0f3', link: '/tryon' },
  ];

  return (
    <div className="home">

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <p className="hero-tag">New Collection 2026</p>
          <h1 className="hero-title">
            Dress to<br />
            <span className="hero-highlight">Impress</span>
          </h1>
          <p className="hero-desc">
            Discover the latest trends in fashion. Try clothes virtually before you buy!
          </p>
          <div className="hero-btns">
            <Link to="/products" className="hero-btn-primary">
              Shop Now
            </Link>
            <Link to="/tryon" className="hero-btn-secondary">
              ✨ Virtual Try-On
            </Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <strong>500+</strong>
              <span>Products</span>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <strong>50K+</strong>
              <span>Happy Customers</span>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <strong>Free</strong>
              <span>Delivery</span>
            </div>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-badge hero-badge-1">👗 AI Try-On</div>
          <div className="hero-badge hero-badge-2">🚚 Free Delivery</div>
          <div className="hero-badge hero-badge-3">⭐ Top Rated</div>
          <div className="hero-image-placeholder">
            <span>👔</span>
            <p>FitAI Fashion</p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="categories-section">
        <div className="section-header">
          <h2>Shop by Category</h2>
          <Link to="/products">View All →</Link>
        </div>
        <div className="categories-grid">
          {categories.map(cat => (
            <Link
              key={cat.name}
              to={cat.link}
              className="category-card"
              style={{ background: cat.color }}
            >
              <span className="category-emoji">{cat.emoji}</span>
              <span className="category-name">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="featured-section">
        <div className="section-header">
          <h2>Trending Now 🔥</h2>
          <Link to="/products">See All</Link>
        </div>

        {loading ? (
          <div className="page-loading">
            <div className="spinner" />
            <p>Loading products...</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map(product => (
              <div
                key={product._id}
                className="product-card"
                onClick={() => navigate(`/products/${product._id}`)}
              >
                <div className="product-card-img">
                  <img src={product.image} alt={product.name} />
                  <div className="product-card-overlay">
                    <button className="quick-view-btn">Quick View</button>
                  </div>
                  <span className="product-badge">NEW</span>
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
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Try-On Banner */}
      <section className="tryon-banner">
        <div className="tryon-banner-content">
          <p className="tryon-banner-tag">Powered by AI</p>
          <h2>Try Before You Buy!</h2>
          <p>Upload your photo and see how clothes look on YOU before purchasing. No more returns!</p>
          <Link to="/tryon" className="tryon-banner-btn">
            Try It Now →
          </Link>
        </div>
        <div className="tryon-banner-icons">
          <span>🤖</span>
          <span>👗</span>
          <span>📸</span>
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        {[
          { icon: '🚚', title: 'Free Delivery', desc: 'On orders above ₹499' },
          { icon: '↩️', title: 'Easy Returns', desc: '30-day return policy' },
          { icon: '🔒', title: 'Secure Payment', desc: '100% safe checkout' },
          { icon: '✨', title: 'AI Try-On', desc: 'See before you buy' },
        ].map(f => (
          <div key={f.title} className="feature-card">
            <span className="feature-icon">{f.icon}</span>
            <div>
              <p className="feature-title">{f.title}</p>
              <p className="feature-desc">{f.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <h3>Virtual TryOn Store</h3>
            <p>India's first AI-powered virtual try-on fashion store. Look great, feel confident!</p>
          </div>
          <div className="footer-links">
            <h4>Quick Links</h4>
            <Link to="/products">Products</Link>
            <Link to="/tryon">Virtual Try-On</Link>
            <Link to="/orders">My Orders</Link>
            <Link to="/cart">Cart</Link>
          </div>
          <div className="footer-links">
            <h4>Categories</h4>
            <Link to="/products">Men</Link>
            <Link to="/products">Women</Link>
            <Link to="/products">Kids</Link>
            <Link to="/products">Kurtas</Link>
          </div>
          <div className="footer-links">
            <h4>Help</h4>
            <a href="#">FAQ</a>
            <a href="#">Shipping Policy</a>
            <a href="#">Return Policy</a>
            <a href="#">Contact Us</a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 Virtual TryOn Store. Built with ❤️ by Jagan Mohan Goud</p>
        </div>
      </footer>

    </div>
  );
};

export default Home;