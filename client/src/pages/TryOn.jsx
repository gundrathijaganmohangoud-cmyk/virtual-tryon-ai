import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

import './TryOn.css';



const TryOn = () => {
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const product = location.state?.product || null;

  const imageInputRef = useRef(null);
  const canvasRef = useRef(null);
  const [userPhotoUrl, setUserPhotoUrl] = useState('');
  const [userPhotoFile, setUserPhotoFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [tryOnDone, setTryOnDone] = useState(false);
  const [resultImage, setResultImage] = useState('');
  const [mode, setMode] = useState('ai'); // 'ai' or 'quick'
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!authLoading) {
      if (!user || !token) {
        toast.error('Please login to use Try-On');
        navigate('/login');
      }
    }
  }, [user, token, authLoading, navigate]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUserPhotoFile(file);
      setUserPhotoUrl(URL.createObjectURL(file));
      setTryOnDone(false);
      setResultImage('');
      setStep(2);
    }
  };

  // MODE 1 — Fal.ai Realistic AI Try-On
  const handleAITryOn = async () => {
  if (!userPhotoFile) return toast.error('Please upload your photo!');
  if (!product) return toast.error('No product selected!');
  if (!token) return toast.error('Not authenticated. Please login again.');

  setProcessing(true);
  toast.info('🤖 Uploading photo to AI...');

  try {
    // Step 1 - Upload user photo to cloudinary via backend
    const formData = new FormData();
    formData.append('photo', userPhotoFile);

    const uploadRes = await fetch(`${import.meta.env.VITE_API_URL}/api/tryon/upload-photo`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!uploadRes.ok) {
      if (uploadRes.status === 401) {
        toast.error('Session expired. Please login again.');
        navigate('/login');
        return;
      }
      throw new Error(`Upload failed with status ${uploadRes.status}`);
    }

    const uploadData = await uploadRes.json();

    if (!uploadData.photoUrl) {
      throw new Error('Photo upload failed - no URL returned');
    }

    toast.info('🤖 AI is generating realistic try-on... (30 seconds)');

    // Step 2 - Call Fal.ai via backend
    const falRes = await fetch(`${import.meta.env.VITE_API_URL}/api/faltryon/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        modelImageUrl: uploadData.photoUrl,
        garmentImageUrl: product.image,
      }),
    });

    if (!falRes.ok) {
      const errorText = await falRes.text();
      
      // Parse error message from response
      let errorMessage = 'AI generation failed';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || 'AI generation failed';
      } catch (e) {
        errorMessage = errorText || `Server error (${falRes.status})`;
      }

      if (falRes.status === 503) {
        console.warn('Faltryon unavailable, using quick try-on fallback:', errorMessage);
        toast.warning('⚠️ AI service unavailable. Using Quick Try-On instead...');
        setProcessing(false);
        // Fallback to quick try-on after brief delay
        setTimeout(() => {
          handleQuickTryOn();
        }, 1000);
        return;
      }

      console.error('Faltryon error response:', errorText, falRes.status);
      
      if (falRes.status === 401) {
        toast.error('Session expired. Please login again.');
        navigate('/login');
        return;
      } else if (falRes.status === 429) {
        toast.error('⏳ Too many requests. Please wait before trying again.');
        throw new Error('Rate limited - please wait');
      } else {
        throw new Error(`${errorMessage}`);
      }
    }

    const falData = await falRes.json();
    console.log('Faltryon response:', falData);

    if (falData?.resultUrl) {
      setResultImage(falData.resultUrl);
      setTryOnDone(true);
      setStep(3);
      toast.success('🎉 Realistic AI Try-On complete!');
    } else {
      throw new Error(falData?.message || 'AI generation failed');
    }

  } catch (err) {
    console.error('AI Try-On error:', err);
    const errorMsg = err.message || 'Unknown error occurred';
    
    // Fallback to Quick Try-On on any AI error
    if (!tryOnDone) {
      toast.warning('⚠️ AI Try-On unavailable. Using Quick Try-On instead...');
      setProcessing(false);
      setTimeout(() => {
        handleQuickTryOn();
      }, 1000);
      return;
    }
  }

  setProcessing(false);
};

  // MODE 2 — MediaPipe Quick Try-On (fallback)
  const handleQuickTryOn = async () => {
    if (!userPhotoUrl) return toast.error('Please upload your photo!');
    if (!product) return toast.error('No product selected!');

    setProcessing(true);

    try {
      const { Pose } = await import('@mediapipe/pose');

      const pose = new Pose({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
      });

      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      const userImg = new Image();
      userImg.src = userPhotoUrl;
      await new Promise((resolve) => { userImg.onload = resolve; });

      pose.onResults((results) => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        canvas.width = userImg.width;
        canvas.height = userImg.height;
        ctx.drawImage(userImg, 0, 0, canvas.width, canvas.height);

        if (results.poseLandmarks?.[11] && results.poseLandmarks?.[12]) {
          const landmarks = results.poseLandmarks;
          const leftShoulder = landmarks[11];
          const rightShoulder = landmarks[12];
          const leftHip = landmarks[23];
          const rightHip = landmarks[24];

          const lsX = leftShoulder.x * canvas.width;
          const rsX = rightShoulder.x * canvas.width;
          const lsY = leftShoulder.y * canvas.height;
          const rsY = rightShoulder.y * canvas.height;
          const lhY = leftHip ? leftHip.y * canvas.height : lsY + canvas.height * 0.3;
          const rhY = rightHip ? rightHip.y * canvas.height : rsY + canvas.height * 0.3;

          const shoulderWidth = Math.abs(lsX - rsX);
          const dressWidth = shoulderWidth * 1.6;
          const torsoHeight = Math.abs(((lhY + rhY) / 2) - ((lsY + rsY) / 2));
          const dressHeight = torsoHeight * 1.4;
          const centerX = (lsX + rsX) / 2;
          const topY = Math.min(lsY, rsY) - dressHeight * 0.15;

          const dressImg = new Image();
          dressImg.crossOrigin = 'anonymous';
          dressImg.src = product.image;
          dressImg.onload = () => {
            ctx.globalAlpha = 0.92;
            ctx.drawImage(dressImg, centerX - dressWidth / 2, topY, dressWidth, dressHeight);
            ctx.globalAlpha = 1.0;

            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, canvas.height - 36, canvas.width, 36);
            ctx.fillStyle = 'white';
            ctx.font = `bold ${canvas.width * 0.03}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText('Virtual Try-On AI ✨', canvas.width / 2, canvas.height - 12);

            setResultImage('');
            setTryOnDone(true);
            setStep(3);
            setProcessing(false);
            toast.success('✅ Quick Try-On complete!');
          };
        } else {
          setProcessing(false);
          toast.warning('Body not detected. Try a full body photo!');
        }
      });

      await pose.send({ image: userImg });

    } catch (err) {
      console.error(err);
      toast.error('Try-on failed. Please try again!');
      setProcessing(false);
    }
  };

  const handleGenerate = () => {
    if (mode === 'ai') {
      handleAITryOn();
    } else {
      handleQuickTryOn();
    }
  };

  const handleDownload = () => {
    if (resultImage) {
      const link = document.createElement('a');
      link.download = `tryon-${product?.name || 'outfit'}.png`;
      link.href = resultImage;
      link.target = '_blank';
      link.click();
    } else {
      const canvas = canvasRef.current;
      const link = document.createElement('a');
      link.download = `tryon-${product?.name || 'outfit'}.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
    toast.success('Downloaded! 📥');
  };

  return (
    <div className="tryon-page">
      <div className="tryon-header">
        <h1>👗 Virtual Try-On Studio</h1>
        <p>AI powered realistic virtual try-on!</p>
      </div>

      <div className="tryon-container">
        {/* LEFT */}
        <div className="tryon-left">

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

          {/* Mode Selector */}
          <div className="mode-selector">
            <p className="mode-title">Try-On Mode:</p>
            <div className="mode-buttons">
              <button
                className={`mode-btn ${mode === 'ai' ? 'active' : ''}`}
                onClick={() => setMode('ai')}
              >
                🤖 AI Realistic
              </button>
              <button
                className={`mode-btn ${mode === 'quick' ? 'active' : ''}`}
                onClick={() => setMode('quick')}
              >
                ⚡ Quick Preview
              </button>
            </div>
            {mode === 'ai' && (
              <p className="mode-desc">
                ✨ Generates a realistic photo of you wearing the outfit!
              </p>
            )}
            {mode === 'quick' && (
              <p className="mode-desc">
                ⚡ Instant overlay using body detection. Faster but less realistic.
              </p>
            )}
          </div>

          {/* Steps */}
          <div className="steps">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>
              <span className="step-num">1</span>
              <span>Upload your photo</span>
            </div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>
              <span className="step-num">2</span>
              <span>{mode === 'ai' ? 'AI generates try-on' : 'Body detected'}</span>
            </div>
            <div className={`step ${step >= 3 ? 'active' : ''}`}>
              <span className="step-num">3</span>
              <span>Download or buy!</span>
            </div>
          </div>

          {/* Tips */}
          <div className="tips-box">
            <p>📸 <strong>Tips for best results:</strong></p>
            <p>✅ Full body photo</p>
            <p>✅ Stand straight facing camera</p>
            <p>✅ Good lighting</p>
            <p>✅ Plain background</p>
          </div>

          {/* Upload */}
          <label className="upload-label">
            📷 Choose Your Photo
            <input
              type="file"
              accept="image/*"
              ref={imageInputRef}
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

          {userPhotoUrl && product && (
            <button
              className="generate-btn"
              onClick={handleGenerate}
              disabled={processing}
            >
              {processing
                ? mode === 'ai' ? '🤖 AI Generating...' : '⚡ Processing...'
                : mode === 'ai' ? '🤖 Generate AI Try-On' : '⚡ Quick Try-On'}
            </button>
          )}

          {tryOnDone && (
            <button className="download-btn" onClick={handleDownload}>
              📥 Download Result
            </button>
          )}
        </div>

        {/* RIGHT - Result */}
        <div className="tryon-right">
          <h3>Try-On Preview</h3>
          {!tryOnDone && !processing && (
            <div className="canvas-placeholder">
              <p>👆 Upload your photo and click Generate!</p>
            </div>
          )}
          {processing && (
            <div className="canvas-placeholder">
              <p>{mode === 'ai' ? '🤖 AI is generating your realistic try-on...' : '⚡ Detecting body pose...'}</p>
              <p className="processing-sub">This may take 20-30 seconds</p>
              <div className="ai-spinner" />
            </div>
          )}

          {/* AI Result Image */}
          {tryOnDone && resultImage && (
            <img
              src={resultImage}
              alt="AI Try-On Result"
              style={{ width: '100%', borderRadius: '12px' }}
            />
          )}

          {/* Quick Mode Canvas */}
          <canvas
            ref={canvasRef}
            style={{
              display: tryOnDone && !resultImage ? 'block' : 'none',
              borderRadius: '12px',
              maxWidth: '100%',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default TryOn;