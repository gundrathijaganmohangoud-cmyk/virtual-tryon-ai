const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
require('dotenv').config();

// Helper to fetch image as blob
const fetchImageAsBlob = async (url) => {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mimeType = response.headers.get('content-type') || 'image/jpeg';
  return new Blob([buffer], { type: mimeType });
};

router.post('/generate', protect, async (req, res) => {
  try {
    const { modelImageUrl, garmentImageUrl } = req.body;

    if (!modelImageUrl || !garmentImageUrl) {
      return res.status(400).json({ message: 'Both images required' });
    }

    console.log('🤖 Fetching images...');

    const { Client } = await import('@gradio/client');

    // Fetch both images as blobs
    const [modelBlob, garmentBlob] = await Promise.all([
      fetchImageAsBlob(modelImageUrl),
      fetchImageAsBlob(garmentImageUrl),
    ]);
   console.log('HF Token loaded:', process.env.HF_TOKEN ? 'YES ✅' : 'NO ❌');
    const client = await Client.connect('yisol/IDM-VTON', {
  hf_token: process.env.HF_TOKEN,
  headers: {
    'Authorization': `Bearer ${process.env.HF_TOKEN}`,
  },
});

    console.log('✅ Connected! Running prediction...');

    const result = await client.predict('/tryon', [
      { background: modelBlob, layers: [], composite: null },
      garmentBlob,
      'upper body clothing',
      true,
      false,
      30,
      42,
    ]);

    console.log('✅ Prediction done!');
    console.log('Result data:', JSON.stringify(result?.data?.[0]));

    if (result?.data?.[0]) {
      const imageData = result.data[0];
      // Handle different response formats
      if (imageData?.url) {
        return res.status(200).json({ resultUrl: imageData.url });
      } else if (imageData?.path) {
        return res.status(200).json({ resultUrl: imageData.path });
      } else if (typeof imageData === 'string') {
        return res.status(200).json({ resultUrl: imageData });
      }
    }

    res.status(500).json({ message: 'No image in response', data: result?.data });

  } catch (error) {
    console.error('Error details:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
