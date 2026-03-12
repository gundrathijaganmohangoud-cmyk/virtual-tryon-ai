const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
require('dotenv').config();

router.post('/generate', protect, async (req, res) => {
  try {
    const { modelImageUrl, garmentImageUrl } = req.body;

    if (!modelImageUrl || !garmentImageUrl) {
      return res.status(400).json({ message: 'Both images required' });
    }

    console.log('🤖 Calling Hugging Face IDM-VTON...');

    const response = await fetch(
      'https://router.huggingface.co/models/yisol/IDM-VTON',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.HF_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: {
            human_img: modelImageUrl,
            garm_img: garmentImageUrl,
            garment_des: 'upper body clothing item',
            is_checked: true,
            is_checked_crop: false,
            denoise_steps: 30,
            seed: 42,
          },
        }),
      }
    );

    console.log('HF Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('HF Error:', errorText);
      return res.status(500).json({ message: 'HF API failed', error: errorText });
    }

    const imageBuffer = await response.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString('base64');
    const resultUrl = `data:image/png;base64,${base64Image}`;

    console.log('✅ Try-on generated successfully!');
    res.status(200).json({ resultUrl });

  } catch (error) {
    console.error('Try-on error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
