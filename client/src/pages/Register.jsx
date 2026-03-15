import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { toast } from 'react-toastify';
import { FiShoppingBag, FiMail, FiLock, FiUser } from 'react-icons/fi';
import './Auth.css';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post('/api/auth/register', { name, email, password });
      login(res.data.user, res.data.token);
      toast.success('Registration successful!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form__brand">
          <FiShoppingBag />
          <span>Virtual TryOn & Shopping</span>
        </div>
        <h2>Create Account</h2>
        <p className="auth-form__subtitle">Join us and start shopping</p>
        <div className="auth-form__field">
          <FiUser className="auth-form__icon" />
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            id="register-name"
          />
        </div>
        <div className="auth-form__field">
          <FiMail className="auth-form__icon" />
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            id="register-email"
          />
        </div>
        <div className="auth-form__field">
          <FiLock className="auth-form__icon" />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            id="register-password"
          />
        </div>
        <button type="submit" disabled={loading} id="register-submit">
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
        <p className="auth-form__footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;