const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Health check endpoint - verify HF token and connection
router.get('/health', async (req, res) => {
  try {
    console.log('🏥 Health Check: Verifying setup...');
    
    const checks = {
      hf_token_set: !!process.env.HF_TOKEN,
      cloudinary_configured: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY),
      hf_token_format: process.env.HF_TOKEN ? process.env.HF_TOKEN.startsWith('hf_') : false,
    };
    
    console.log('Health checks:', checks);
    
    if (checks.hf_token_set && checks.hf_token_format) {
      try {
        // Test HF token by calling the space with timeout
        console.log('Testing Gradio space accessibility...');
        
        const testRes = await Promise.race([
          fetch('https://yisol-idm-vton.hf.space/api/predict', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.HF_TOKEN}`,
            },
            body: JSON.stringify({ data: [] }),
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Health check timeout')), 10000)
          ),
        ]);
        
        const responseText = await testRes.text();
        checks.gradio_accessible = testRes.status < 500;
        checks.gradio_status = testRes.status;
        checks.gradio_response_preview = responseText.slice(0, 100);
        console.log(`✅ Gradio space responded with status ${testRes.status}`);
      } catch (err) {
        checks.gradio_accessible = false;
        checks.gradio_error = err.message;
        console.error('❌ Gradio connection test failed:', err.message);
      }
    } else {
      console.warn('⚠️ HF_TOKEN not properly configured');
    }
    
    const allHealthy = checks.hf_token_set && checks.hf_token_format && checks.cloudinary_configured && checks.gradio_accessible;
    
    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? 'healthy' : 'degraded',
      checks,
      recommendations: !allHealthy ? [
        !checks.hf_token_set && 'Set HF_TOKEN in .env file (get from https://huggingface.co/settings/tokens)',
        !checks.hf_token_format && 'HF_TOKEN must start with "hf_"',
        !checks.cloudinary_configured && 'Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY',
        !checks.gradio_accessible && 'Gradio space is inaccessible. Check token validity or space status.'
      ].filter(Boolean) : [],
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Simplified check endpoint - just check if HF_TOKEN is valid
router.get('/check-token', async (req, res) => {
  try {
    const hasToken = !!process.env.HF_TOKEN;
    const isValid = hasToken && process.env.HF_TOKEN.startsWith('hf_');
    
    res.json({
      has_token: hasToken,
      is_valid: isValid,
      token_preview: hasToken ? `${process.env.HF_TOKEN.slice(0, 10)}...` : 'NOT SET',
      help: !isValid ? 'Go to https://huggingface.co/settings/tokens and create a new token, then set HF_TOKEN in .env' : 'Token looks valid'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const uploadBufferToCloudinary = async (buffer, fileName) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'virtual-tryon-ai/results',
        resource_type: 'auto',
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
};

router.post('/generate', protect, async (req, res) => {
  try {
    const { modelImageUrl, garmentImageUrl } = req.body;

    if (!modelImageUrl || !garmentImageUrl) {
      return res.status(400).json({ message: 'Both images are required' });
    }

    // Validate image URLs
    if (!modelImageUrl.startsWith('http') || !garmentImageUrl.startsWith('http')) {
      return res.status(400).json({ message: 'Invalid image URLs' });
    }

    console.log('🤖 AI Try-On: Fetching images...');

    const fetchWithTimeout = (url, timeoutMs) => {
      return Promise.race([
        fetch(url),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Fetch timeout')), timeoutMs)
        ),
      ]);
    };

    try {
      // Fetch images with proper error handling
      let modelBlob, garmentBlob;
      try {
        const [modelRes, garmentRes] = await Promise.all([
          fetchWithTimeout(modelImageUrl, 15000),
          fetchWithTimeout(garmentImageUrl, 15000),
        ]);

        if (!modelRes.ok) {
          throw new Error(`Model image fetch failed: ${modelRes.status}`);
        }
        if (!garmentRes.ok) {
          throw new Error(`Garment image fetch failed: ${garmentRes.status}`);
        }

        const modelBuffer = await modelRes.arrayBuffer();
        const garmentBuffer = await garmentRes.arrayBuffer();

        modelBlob = new Blob([modelBuffer], { type: modelRes.headers.get('content-type') || 'image/jpeg' });
        garmentBlob = new Blob([garmentBuffer], { type: garmentRes.headers.get('content-type') || 'image/jpeg' });
      } catch (fetchError) {
        console.error('Image fetch error:', fetchError);
        return res.status(400).json({ 
          message: 'Failed to fetch images. Ensure URLs are valid and images are accessible.',
          error: fetchError.message 
        });
      }

      // Validate HF_TOKEN
      if (!process.env.HF_TOKEN) {
        console.error('❌ HF_TOKEN is not set in environment variables');
        return res.status(500).json({ 
          message: 'Server configuration error: HF_TOKEN not found.',
          error: 'Missing authentication token'
        });
      }
      console.log('✅ HF_TOKEN is set');

      console.log('✅ Images fetched! Connecting to AI model via direct API...');

      let result;
      try {
        // Use direct HTTP API instead of Gradio client to avoid config resolution issues
        const spaceUrl = 'https://yisol-idm-vton.hf.space/api/predict';
        
        console.log('🔌 Attempting to call Gradio API...');
        
        // Convert blobs to base64 for API call
        const modelBuffer = await modelBlob.arrayBuffer();
        const garmentBuffer = await garmentBlob.arrayBuffer();
        
        console.log('Image sizes:', {
          model: `${(modelBuffer.byteLength / 1024 / 1024).toFixed(2)}MB`,
          garment: `${(garmentBuffer.byteLength / 1024 / 1024).toFixed(2)}MB`
        });

        const modelBase64 = Buffer.from(modelBuffer).toString('base64');
        const garmentBase64 = Buffer.from(garmentBuffer).toString('base64');
        
        console.log('Base64 encoded sizes:', {
          model: `${(modelBase64.length / 1024 / 1024).toFixed(2)}MB`,
          garment: `${(garmentBase64.length / 1024 / 1024).toFixed(2)}MB`
        });
        
        const payload = {
          data: [
            `data:image/jpeg;base64,${modelBase64}`,
            `data:image/jpeg;base64,${garmentBase64}`,
            'upper body clothing',
            true,
            false,
            30,
            42,
          ]
        };
        
        console.log('📤 Sending prediction request to Gradio space...');
        
        const predictionRes = await Promise.race([
          fetch(spaceUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.HF_TOKEN}`,
            },
            body: JSON.stringify(payload),
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('AI prediction timeout')), 120000)
          ),
        ]);
        
        // Check response status BEFORE trying to parse JSON
        if (!predictionRes.ok) {
          const errorText = await predictionRes.text();
          console.error(`❌ Gradio API Error ${predictionRes.status}:`, errorText.slice(0, 300));
          
          if (predictionRes.status === 401) {
            console.error('❌ HF_TOKEN is invalid or expired');
            return res.status(503).json({
              message: 'Authentication failed with HuggingFace.',
              error: 'Invalid or expired HF_TOKEN',
              troubleshooting: [
                '1. Go to https://huggingface.co/settings/tokens',
                '2. Create a new token (if needed)',
                '3. Copy the token and update HF_TOKEN in .env',
                '4. Restart the server'
              ],
              diagnostic_url: '/api/faltryon/check-token'
            });
          }
          
          if (predictionRes.status === 500) {
            console.error('❌ Gradio space returned 500 error');
            return res.status(503).json({
              message: 'AI service returned an error. This could be due to:',
              error: 'Gradio API 500 Internal Server Error',
              possible_causes: [
                'Invalid HF_TOKEN - token may be expired or unauthorized',
                'Gradio space temporarily offline - try again in a few minutes',
                'Payload format incorrect - the AI model may not accept the input format'
              ],
              troubleshooting: [
                '1. Check HF_TOKEN validity at /api/faltryon/check-token',
                '2. Verify token at https://huggingface.co/settings/tokens',
                '3. Try again in a few moments',
                '4. Check space status at https://huggingface.co/spaces/yisol/IDM-VTON'
              ]
            });
          }
          
          if (predictionRes.status === 503) {
            return res.status(503).json({
              message: 'Hugging Face space is currently unavailable or offline.',
              error: 'HF Space Error: ' + errorText.slice(0, 200),
              troubleshooting: 'Check space status at https://huggingface.co/spaces/yisol/IDM-VTON'
            });
          }
          
          throw new Error(`Gradio API returned ${predictionRes.status}: ${errorText.slice(0, 200)}`);
        }
        
        // Now safely parse JSON
        let result;
        try {
          result = await predictionRes.json();
        } catch (parseError) {
          console.error('❌ Failed to parse prediction response:', parseError.message);
          const responseText = await predictionRes.text();
          console.error('Raw response:', responseText.slice(0, 500));
          throw new Error(`Invalid JSON response from AI: ${parseError.message}`);
        }
        
        console.log('✅ AI prediction complete!');
        console.log('Result structure:', {
          hasData: !!result?.data,
          dataLength: Array.isArray(result?.data) ? result.data.length : 'not array',
        });
      } catch (predictionError) {
        console.error('❌ Prediction error:', predictionError.message);
        
        // Check specific error types
        if (predictionError.message?.includes('timeout') || predictionError.message?.includes('ECONNREFUSED')) {
          return res.status(503).json({ 
            message: 'AI processing timeout. The Hugging Face service may be experiencing high load.',
            error: 'Service timeout',
            troubleshooting: 'Try again in a few moments'
          });
        }
        
        if (predictionError.message?.includes('429') || predictionError.message?.includes('rate limit')) {
          return res.status(429).json({ 
            message: 'Too many requests to the AI service. Please wait.',
            error: 'Rate limited'
          });
        }

        if (predictionError.message?.includes('space is in error')) {
          return res.status(503).json({
            message: 'The AI model space is offline or experiencing issues.',
            error: 'HuggingFace space error',
            troubleshooting: 'Check https://huggingface.co/spaces/yisol/IDM-VTON'
          });
        }

        // Re-throw for outer catch to handle
        throw predictionError;
      }

      if (!result?.data || result.data.length === 0) {
        return res.status(500).json({ message: 'AI model did not return valid results' });
      }

      // Get the result image
      let resultImageUrl = null;
      const imageData = result.data[0];

      // Handle different response formats from Gradio
      if (typeof imageData === 'object' && imageData !== null) {
        if (imageData?.url) {
          resultImageUrl = imageData.url;
        } else if (imageData?.path) {
          resultImageUrl = imageData.path;
        } else if (imageData?.name) {
          // Sometimes it's just a filename
          resultImageUrl = `https://yisol-idm-vton.hf.space/file=${imageData.name}`;
        }
      } else if (typeof imageData === 'string' && imageData.startsWith('http')) {
        resultImageUrl = imageData;
      }

      console.log('Result image data:', imageData);
      console.log('Extracted result URL:', resultImageUrl);

      if (!resultImageUrl) {
        return res.status(500).json({ 
          message: 'Could not extract image from AI response',
          debug: 'No valid URL found in response data'
        });
      }

      console.log('🔄 Processing result image...');

      try {
        // Try to fetch and upload the image to Cloudinary
        console.log('📥 Fetching result image:', resultImageUrl);
        
        const resultRes = await Promise.race([
          fetch(resultImageUrl),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Result image fetch timeout')), 30000)
          ),
        ]);
        
        if (!resultRes.ok) {
          throw new Error(`Failed to fetch result image: ${resultRes.status}`);
        }

        const resultBuffer = await resultRes.arrayBuffer();
        
        console.log('📤 Uploading to Cloudinary...');
        const uploadResult = await uploadBufferToCloudinary(Buffer.from(resultBuffer), 'tryon-result.png');
        
        console.log('✅ Successfully uploaded to Cloudinary:', uploadResult);
        return res.status(200).json({ 
          resultUrl: uploadResult,
          message: 'Virtual try-on completed successfully!' 
        });
      } catch (uploadError) {
        console.error('Image processing error:', uploadError);
        
        // Fallback: Return the Gradio URL with warning
        console.log('⚠️ Fallback: Returning temporary image URL');
        return res.status(200).json({ 
          resultUrl: resultImageUrl,
          message: 'Try-on generated (temporary URL)',
          warning: 'Image URL may expire in 2 hours. Download soon.' 
        });
      }

    } catch (predictionError) {
      console.error('Prediction Error:', predictionError.message);
      console.error('Full error:', predictionError);
      
      // Check if it's a timeout or rate limit issue
      if (predictionError.message?.includes('timeout') || predictionError.message?.includes('429')) {
        return res.status(503).json({ 
          message: 'AI service is busy. Please try again in a few moments.',
          error: 'Service temporarily unavailable' 
        });
      }

      // Check if it's an invalid JSON error (likely bad response from AI)
      if (predictionError.message?.includes('JSON') || predictionError.message?.includes('parse')) {
        return res.status(503).json({
          message: 'The AI service returned an invalid response. Please try again.',
          error: 'AI service error - invalid response',
          troubleshooting: 'The Hugging Face space may be experiencing issues. Try again in a few moments.'
        });
      }

      return res.status(500).json({ 
        message: `AI prediction failed: ${predictionError.message}`,
        error: predictionError.message 
      });
    }

  } catch (error) {
    console.error('❌ Fatal Error:', error);
    res.status(500).json({ 
      message: 'Virtual try-on service error',
      error: error.message 
    });
  }
});

module.exports = router;

