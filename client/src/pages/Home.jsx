import { Link } from 'react-router-dom';
import { FiShoppingBag, FiCamera, FiTruck, FiStar, FiZap, FiShield } from 'react-icons/fi';
import './Home.css';

const Home = () => {
  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero__bg-shapes">
          <div className="hero__shape hero__shape--1" />
          <div className="hero__shape hero__shape--2" />
          <div className="hero__shape hero__shape--3" />
        </div>
        <div className="hero__content">
          <span className="hero__badge">✨ AI-Powered Fashion</span>
          <h1 className="hero__title">
            Try Before You Buy with
            <span className="hero__title-gradient"> Virtual TryOn</span>
          </h1>
          <p className="hero__subtitle">
            Experience the future of online shopping. Our AI technology lets you see how clothes
            look on you before making a purchase — from the comfort of your home.
          </p>
          <div className="hero__actions">
            <Link to="/products" className="btn-primary" id="hero-shop-btn">
              <FiShoppingBag />
              Shop Now
            </Link>
            <Link to="/register" className="btn-secondary" id="hero-start-btn">
              Get Started Free
            </Link>
          </div>
          <div className="hero__stats">
            <div className="hero__stat">
              <strong>500+</strong>
              <span>Products</span>
            </div>
            <div className="hero__stat-divider" />
            <div className="hero__stat">
              <strong>10K+</strong>
              <span>Happy Users</span>
            </div>
            <div className="hero__stat-divider" />
            <div className="hero__stat">
              <strong>98%</strong>
              <span>Satisfaction</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="features__inner">
          <span className="section-badge">Why Choose Us</span>
          <h2 className="features__title">Everything You Need</h2>
          <p className="features__subtitle">
            A seamless shopping experience powered by cutting-edge technology
          </p>
          <div className="features__grid">
            <div className="feature-card">
              <div className="feature-card__icon feature-card__icon--purple">
                <FiShoppingBag />
              </div>
              <h3>Wide Collection</h3>
              <p>Explore thousands of trendy outfits curated for every style and occasion.</p>
            </div>
            <div className="feature-card">
              <div className="feature-card__icon feature-card__icon--pink">
                <FiCamera />
              </div>
              <h3>AI Virtual Try-On</h3>
              <p>See how clothes look on you with our realistic AI-powered virtual fitting room.</p>
            </div>
            <div className="feature-card">
              <div className="feature-card__icon feature-card__icon--green">
                <FiTruck />
              </div>
              <h3>Fast Delivery</h3>
              <p>Get your favorite outfits delivered quickly and safely to your doorstep.</p>
            </div>
            <div className="feature-card">
              <div className="feature-card__icon feature-card__icon--blue">
                <FiStar />
              </div>
              <h3>Premium Quality</h3>
              <p>Every product is quality-checked to ensure you get the best.</p>
            </div>
            <div className="feature-card">
              <div className="feature-card__icon feature-card__icon--amber">
                <FiZap />
              </div>
              <h3>Instant Results</h3>
              <p>AI generates your virtual try-on in seconds, not minutes.</p>
            </div>
            <div className="feature-card">
              <div className="feature-card__icon feature-card__icon--teal">
                <FiShield />
              </div>
              <h3>Secure Payments</h3>
              <p>Your transactions are protected with enterprise-grade encryption.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works">
        <div className="how-it-works__inner">
          <span className="section-badge">How It Works</span>
          <h2>Three Simple Steps</h2>
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-card__number">01</div>
              <h3>Browse & Select</h3>
              <p>Explore our curated collection and pick your favorite outfit.</p>
            </div>
            <div className="step-card__arrow">→</div>
            <div className="step-card">
              <div className="step-card__number">02</div>
              <h3>Try On Virtually</h3>
              <p>Upload your photo and let AI show how the outfit looks on you.</p>
            </div>
            <div className="step-card__arrow">→</div>
            <div className="step-card">
              <div className="step-card__number">03</div>
              <h3>Order & Enjoy</h3>
              <p>Place your order with confidence and enjoy fast delivery.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-section__inner">
          <h2>Ready to Transform Your Shopping Experience?</h2>
          <p>Join thousands of happy customers who shop smarter with Virtual TryOn.</p>
          <Link to="/register" className="btn-primary" id="cta-register-btn">
            Get Started Today
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;