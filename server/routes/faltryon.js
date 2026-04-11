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

    console.log('🤖 AI Try-On: Fetching images...');

    const { Client } = await import('@gradio/client');

    // Fetch images
    let modelBlob, garmentBlob;
    try {
      [modelBlob, garmentBlob] = await Promise.all([
        fetchImageAsBlob(modelImageUrl),
        fetchImageAsBlob(garmentImageUrl),
      ]);
    } catch (fetchError) {
      console.error('Image fetch error:', fetchError);
      return res.status(400).json({ 
        message: 'Failed to fetch images. Ensure image URLs are accessible and not expired.',
        error: fetchError.message 
      });
    }

    console.log('✅ Images fetched! Connecting to AI model...');

    try {
      const client = await Client.connect('yisol/IDM-VTON', {
        hf_token: process.env.HF_TOKEN,
        headers: {
          'Authorization': `Bearer ${process.env.HF_TOKEN}`,
        },
      });

      console.log('✅ Connected to AI model! Running prediction...');

      const result = await client.predict('/tryon', [
        { background: modelBlob, layers: [], composite: null },
        garmentBlob,
        'upper body clothing',
        true,
        false,
        30,
        42,
      ]);

      console.log('✅ AI prediction complete!');

      if (!result?.data?.[0]) {
        return res.status(500).json({ message: 'AI model did not return an image' });
      }

      // Get the result image
      let resultImageUrl = null;
      const imageData = result.data[0];

      // Handle different response formats
      if (imageData?.url) {
        resultImageUrl = imageData.url;
      } else if (imageData?.path) {
        resultImageUrl = imageData.path;
      } else if (typeof imageData === 'string' && imageData.startsWith('http')) {
        resultImageUrl = imageData;
      }

      console.log('🔄 Processing result image...');

      if (resultImageUrl) {
        try {
          // Try to fetch and upload the image
          console.log('📤 Uploading to Cloudinary...');
          const resultBlob = await fetchImageAsBlob(resultImageUrl);
          const buffer = await resultBlob.arrayBuffer();
          
          const uploadResult = await uploadBufferToCloudinary(Buffer.from(buffer), 'tryon-result.png');
          
          console.log('✅ Successfully uploaded to Cloudinary:', uploadResult);
          return res.status(200).json({ 
            resultUrl: uploadResult,
            message: 'Virtual try-on completed successfully!' 
          });
        } catch (uploadError) {
          console.error('Cloudinary upload error:', uploadError);
          
          // Fallback: Return the Gradio URL with warning
          console.log('⚠️ Returning temporary Gradio URL (may expire)');
          return res.status(200).json({ 
            resultUrl: resultImageUrl,
            message: 'Try-on generated (temporary URL - valid for ~2 hours)',
            warning: 'Image URL may expire. Download the image soon.' 
          });
        }
      }

      return res.status(500).json({ 
        message: 'Could not process AI result image',
        debug: 'No valid image URL in response' 
      });

    } catch (predictionError) {
      console.error('Prediction Error:', predictionError.message);
      
      // Check if it's a timeout or rate limit issue
      if (predictionError.message.includes('timeout') || predictionError.message.includes('429')) {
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

