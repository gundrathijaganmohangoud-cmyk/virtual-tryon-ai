import { FiShoppingBag, FiMail, FiMapPin, FiPhone } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__grid">
          {/* Brand */}
          <div className="footer__brand-col">
            <Link to="/" className="footer__brand">
              <FiShoppingBag className="footer__brand-icon" />
              <span>Virtual TryOn & Shopping</span>
            </Link>
            <p className="footer__desc">
              AI-powered virtual try-on platform. See how clothes look on you before you buy.
            </p>
          </div>

          {/* Quick Links */}
          <div className="footer__col">
            <h4 className="footer__heading">Quick Links</h4>
            <Link to="/" className="footer__link">Home</Link>
            <Link to="/products" className="footer__link">Products</Link>
            <Link to="/cart" className="footer__link">Cart</Link>
            <Link to="/orders" className="footer__link">My Orders</Link>
          </div>

          {/* Support */}
          <div className="footer__col">
            <h4 className="footer__heading">Support</h4>
            <Link to="/login" className="footer__link">Login</Link>
            <Link to="/register" className="footer__link">Register</Link>
            <a href="#" className="footer__link">FAQ</a>
            <a href="#" className="footer__link">Privacy Policy</a>
          </div>

          {/* Contact */}
          <div className="footer__col">
            <h4 className="footer__heading">Contact</h4>
            <p className="footer__contact">
              <FiMapPin size={14} />
              Hyderabad, India
            </p>
            <p className="footer__contact">
              <FiMail size={14} />
              support@virtualtryon.com
            </p>
            <p className="footer__contact">
              <FiPhone size={14} />
              +91 9876543210
            </p>
          </div>
        </div>

        <div className="footer__bottom">
          <p>&copy; {new Date().getFullYear()} Virtual TryOn & Shopping. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
