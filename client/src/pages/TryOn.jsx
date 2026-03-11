import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { toast } from 'react-toastify';
import './TryOn.css';

const TryOn = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const canvasRef = useRef(null);

  const product = location.state?.product || null;

  const [userPhoto, setUserPhoto] = useState(null);
  const [userPhotoUrl, setUserPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [tryOnDone, setTryOnDone] = useState(false);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!user) {
      toast.error('Please login to use Try-On');
      navigate('/login');
    }
  }, [user]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUserPhoto(file);
      setUserPhotoUrl(URL.createObjectURL(file));
      setTryOnDone(false);
      setStep(2);
    }
  };

  const handleUpload = async () => {
    if (!userPhoto) return toast.error('Please select a photo first');
    if (!product) return toast.error('No product selected');

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('photo', userPhoto);

      const res = await API.post('/api/tryon/upload-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      await renderTryOn(res.data.photoUrl, product.image);
      setStep(3);
      setTryOnDone(true);
      toast.success('Try-On complete! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    }
    setUploading(false);
  };

  const renderTryOn = (photoUrl, productImageUrl) => {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      const userImg = new Image();
      userImg.crossOrigin = 'anonymous';
      userImg.src = photoUrl;

      userImg.onload = () => {
        canvas.width = 500;
        canvas.height = 600;

        // Draw user photo as background
        ctx.drawImage(userImg, 0, 0, 500, 600);

        // Add clothing overlay
        const clothImg = new Image();
        clothImg.crossOrigin = 'anonymous';
        clothImg.src = productImageUrl;

        clothImg.onload = () => {
          // Overlay clothing in the center-torso area
          ctx.globalAlpha = 0.82;
          ctx.drawImage(clothImg, 100, 150, 300, 320);
          ctx.globalAlpha = 1.0;

          // Add brand watermark
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(0, 560, 500, 40);
          ctx.fillStyle = 'white';
          ctx.font = 'bold 14px Arial';
          ctx.fillText('Virtual Try-On AI ✨', 160, 585);

          resolve();
        };

        clothImg.onerror = () => {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = '#c8a96e';
          ctx.fillRect(100, 150, 300, 320);
          ctx.globalAlpha = 1.0;
          ctx.fillStyle = 'white';
          ctx.font = 'bold 18px Arial';
          ctx.fillText(product.name, 130, 320);
          resolve();
        };
      };
    });
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.download = `tryon-${product?.name || 'outfit'}.png`;
    link.href = canvas.toDataURL();
    link.click();
    toast.success('Image downloaded! 📥');
  };

  return (
    <div className="tryon-page">
      <div className="tryon-header">
        <h1>👗 Virtual Try-On Studio</h1>
        <p>See how clothes look on YOU before buying!</p>
      </div>

      <div className="tryon-container">

        {/* LEFT — Steps */}
        <div className="tryon-left">

          {/* Product Info */}
          {product ? (
            <div className="selected-product">
              <h3>Selected Item</h3>
              <div className="product-preview">
                <img src={product.image} alt={product.name} />
                <div>
                  <p className="product-name">{product.name}</p>
                  <p className="product-price">₹{product.price}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="no-product">
              <p>⚠️ No product selected.</p>
              <button onClick={() => navigate('/products')}>Browse Products</button>
            </div>
          )}

          {/* Steps */}
          <div className="steps">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>
              <span className="step-num">1</span>
              <span>Upload your photo</span>
            </div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>
              <span className="step-num">2</span>
              <span>Generate try-on</span>
            </div>
            <div className={`step ${step >= 3 ? 'active' : ''}`}>
              <span className="step-num">3</span>
              <span>Download or buy!</span>
            </div>
          </div>

          {/* Upload Photo */}
          <div className="upload-section">
            <label className="upload-label">
              📷 Choose Your Photo
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                style={{ display: 'none' }}
              />
            </label>
            {userPhotoUrl && (
              <div className="photo-preview">
                <img src={userPhotoUrl} alt="Your photo" />
                <p>✅ Photo ready!</p>
              </div>
            )}
          </div>

          {/* Generate Button */}
          {userPhotoUrl && product && (
            <button
              className="generate-btn"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? '⏳ Generating...' : '✨ Generate Try-On'}
            </button>
          )}

          {/* Download Button */}
          {tryOnDone && (
            <button className="download-btn" onClick={handleDownload}>
              📥 Download Result
            </button>
          )}
        </div>

        {/* RIGHT — Canvas Result */}
        <div className="tryon-right">
          <h3>Try-On Preview</h3>
          {!tryOnDone && (
            <div className="canvas-placeholder">
              <p>👆 Upload your photo and click Generate!</p>
            </div>
          )}
          <canvas
            ref={canvasRef}
            style={{ display: tryOnDone ? 'block' : 'none', borderRadius: '12px', maxWidth: '100%' }}
          />
        </div>

      </div>
    </div>
  );
};

export default TryOn;