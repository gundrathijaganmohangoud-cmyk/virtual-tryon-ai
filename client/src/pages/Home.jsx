import { Link } from 'react-router-dom';
import './Home.css';

const Home = () => {
  return (
    <div className="home">
      <div className="hero">
        <h1>Welcome to <span>FitAI Fashion</span></h1>
        <p>Try clothes virtually before you buy. AI-powered fashion at your fingertips.</p>
        <div className="hero-buttons">
          <Link to="/products" className="btn-primary">Shop Now</Link>
          <Link to="/register" className="btn-secondary">Get Started</Link>
        </div>
      </div>

      <div className="features">
        <div className="feature-card">
          <h3>🛍️ Wide Collection</h3>
          <p>Explore thousands of trendy outfits for men and women.</p>
        </div>
        <div className="feature-card">
          <h3>🤖 AI Try-On</h3>
          <p>See how clothes look on you before purchasing.</p>
        </div>
        <div className="feature-card">
          <h3>🚀 Fast Delivery</h3>
          <p>Get your favorite outfits delivered to your doorstep.</p>
        </div>
      </div>
    </div>
  );
};

export default Home;