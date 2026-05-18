const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const cloudinary = require('cloudinary').v2;
const Jimp = require('jimp');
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
        const { Client } = await import('@gradio/client');
        console.log('Attempting Gradio space connection for health check...');
        
        const testClient = await Client.connect('yisol/IDM-VTON', {
          hf_token: process.env.HF_TOKEN,
        });
        
        checks.gradio_connected = true;
        console.log('✅ Gradio space is accessible');
      } catch (err) {
        checks.gradio_connected = false;
        checks.gradio_error = err.message;
        console.error('❌ Gradio connection failed:', err.message);
      }
    }
    
    const allHealthy = checks.hf_token_set && checks.hf_token_format && checks.cloudinary_configured;
    
    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? 'healthy' : 'degraded',
      checks,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ error: error.message });
  }
});

const fetchImageAsBlob = async (url) => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = response.headers.get('content-type') || 'image/jpeg';
    return new Blob([buffer], { type: mimeType });
  } catch (error) {
    console.error('Error fetching image:', error);
    throw error;
  }
};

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

    try {
      const { Client } = await import('@gradio/client');

      // Fetch images with proper error handling
      let modelBlob, garmentBlob;
      try {
        const [modelRes, garmentRes] = await Promise.all([
          fetch(modelImageUrl, { timeout: 15000 }),
          fetch(garmentImageUrl, { timeout: 15000 }),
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

      console.log('✅ Images fetched! Connecting to AI model...');

      // Debug: Check if HF_TOKEN is set
      if (!process.env.HF_TOKEN) {
        console.error('❌ HF_TOKEN is not set in environment variables');
        return res.status(500).json({ 
          message: 'Server configuration error: HF_TOKEN not found.',
          error: 'Missing authentication token'
        });
      }
      console.log('✅ HF_TOKEN is set');

      let client;
      const maxRetries = 3;
      let lastError;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`🔄 Attempt ${attempt}/${maxRetries}: Connecting to yisol/IDM-VTON...`);
          
          client = await Client.connect('yisol/IDM-VTON', {
            hf_token: process.env.HF_TOKEN,
            headers: {
              'User-Agent': 'VirtualTryOnAI/1.0',
            },
          });
          
          console.log('✅ Successfully connected to Hugging Face space');
          break;
        } catch (connectionError) {
          lastError = connectionError;
          console.error(`❌ Connection attempt ${attempt} failed:`, connectionError.message);
          
          if (attempt < maxRetries) {
            const waitTime = Math.pow(2, attempt) * 1000; // Exponential backoff
            console.log(`⏳ Waiting ${waitTime}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
        }
      }
      
      if (!client) {
        console.error('❌ Failed to connect after all retries:', lastError?.message);
        console.error('Common issues:');
        console.error('1. HF_TOKEN is invalid or expired');
        console.error('2. Gradio space "yisol/IDM-VTON" is offline or private');
        console.error('3. Network connectivity issue from Render to HuggingFace');
        console.error('4. HuggingFace quota exceeded');
        
        return res.status(503).json({ 
          message: 'AI service temporarily unavailable. Gradio space connection failed.',
          error: lastError?.message,
          troubleshooting: 'Verify HF_TOKEN is valid and the yisol/IDM-VTON space is accessible'
        });
      }

      console.log('✅ Connected to AI model! Running prediction...');

      let result;
      try {
        console.log('Preparing inputs for prediction...');
        console.log('Model image type:', modelBlob.constructor.name);
        console.log('Garment image type:', garmentBlob.constructor.name);
        
        const predictionData = [
          modelBlob,
          garmentBlob,
          'upper body clothing',
          true,
          false,
          30,
          42,
        ];
        
        console.log('Sending prediction request...');
        result = await client.predict('/tryon', predictionData);
        
        console.log('✅ AI prediction complete!');
        console.log('Result structure:', {
          hasData: !!result?.data,
          dataLength: result?.data?.length,
          dataType: typeof result?.data
        });
      } catch (predictionError) {
        console.error('❌ Prediction error:', predictionError.message);
        console.error('Error details:', predictionError);
        
        // Check specific error types
        if (predictionError.message?.includes('timeout') || predictionError.message?.includes('ECONNREFUSED')) {
          return res.status(503).json({ 
            message: 'AI processing timeout. Please try with a smaller image or try again later.',
            error: 'Service timeout'
          });
        }
        
        if (predictionError.message?.includes('429') || predictionError.message?.includes('rate limit')) {
          return res.status(429).json({ 
            message: 'Too many requests. Please wait a moment and try again.',
            error: 'Rate limited'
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
        
        const resultRes = await fetch(resultImageUrl, { timeout: 30000 });
        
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
      
      // Check if it's a timeout or rate limit issue
      if (predictionError.message?.includes('timeout') || predictionError.message?.includes('429')) {
        return res.status(503).json({ 
          message: 'AI service is busy. Please try again in a few moments.',
          error: 'Service temporarily unavailable' 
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

