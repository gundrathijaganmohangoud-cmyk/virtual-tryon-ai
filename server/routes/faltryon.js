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

    const [modelBlob, garmentBlob] = await Promise.all([
      fetchImageAsBlob(modelImageUrl),
      fetchImageAsBlob(garmentImageUrl),
    ]);

    console.log('✅ Connected! Running prediction...');

    const client = await Client.connect('yisol/IDM-VTON', {
      hf_token: process.env.HF_TOKEN,
      headers: {
        'Authorization': `Bearer ${process.env.HF_TOKEN}`,
      },
    });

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

    if (result?.data?.[0]) {
      const imageData = result.data[0];
      let imageUrl = imageData?.url || imageData?.path || imageData;

      // Upload result to Cloudinary
      const uploadResult = await cloudinary.uploader.upload(imageUrl, {
        folder: 'virtual-tryon-ai/results',
      });

      console.log('✅ Uploaded to Cloudinary:', uploadResult.secure_url);
      return res.status(200).json({ resultUrl: uploadResult.secure_url });
    }

    res.status(500).json({ message: 'No image in response' });

  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

