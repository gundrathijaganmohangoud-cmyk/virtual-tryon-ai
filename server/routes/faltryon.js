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

// ─── Cloudinary Upload Helper ────────────────────────────────────────────────
const uploadBufferToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'virtual-tryon-ai/results', resource_type: 'auto' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
};

// ─── Fetch with Timeout Helper ────────────────────────────────────────────────
const fetchWithTimeout = (url, options = {}, timeoutMs = 15000) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
};

// ─── GET /api/faltryon/check-token ───────────────────────────────────────────
router.get('/check-token', async (req, res) => {
  try {
    const token = process.env.HF_TOKEN;
    const hasToken = !!token;
    const isValid = hasToken && token.startsWith('hf_');

    res.json({
      has_token: hasToken,
      is_valid: isValid,
      token_preview: hasToken ? `${token.slice(0, 10)}...` : 'NOT SET',
      help: !isValid
        ? 'Go to https://huggingface.co/settings/tokens and create a new token, then set HF_TOKEN in .env'
        : 'Token looks valid',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── GET /api/faltryon/health ─────────────────────────────────────────────────
router.get('/health', async (req, res) => {
  try {
    const token = process.env.HF_TOKEN;
    const checks = {
      hf_token_set: !!token,
      hf_token_format: token ? token.startsWith('hf_') : false,
      cloudinary_configured: !!(
        process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY
      ),
    };

    if (checks.hf_token_set && checks.hf_token_format) {
      try {
        const testRes = await fetchWithTimeout(
          'https://yisol-idm-vton.hf.space/',
          {},
          10000
        );
        checks.space_accessible = testRes.status < 500;
        checks.space_status = testRes.status;
      } catch (err) {
        checks.space_accessible = false;
        checks.space_error = err.message;
      }
    }

    const allHealthy =
      checks.hf_token_set &&
      checks.hf_token_format &&
      checks.cloudinary_configured &&
      checks.space_accessible;

    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? 'healthy' : 'degraded',
      checks,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── POST /api/faltryon/generate ──────────────────────────────────────────────
router.post('/generate', protect, async (req, res) => {
  try {
    const { modelImageUrl, garmentImageUrl } = req.body;

    // ── 1. Validate inputs ──────────────────────────────────────────────────
    if (!modelImageUrl || !garmentImageUrl) {
      return res.status(400).json({ message: 'Both modelImageUrl and garmentImageUrl are required.' });
    }
    if (!modelImageUrl.startsWith('http') || !garmentImageUrl.startsWith('http')) {
      return res.status(400).json({ message: 'Image URLs must start with http/https.' });
    }

    // ── 2. Validate HF_TOKEN ────────────────────────────────────────────────
    const HF_TOKEN = process.env.HF_TOKEN;
    if (!HF_TOKEN || !HF_TOKEN.startsWith('hf_')) {
      console.error('❌ HF_TOKEN is missing or invalid in .env');
      return res.status(500).json({
        message: 'Server configuration error: HF_TOKEN is missing or invalid.',
        troubleshooting: [
          '1. Open server/.env',
          '2. Set HF_TOKEN=hf_yourtoken',
          '3. Restart the server',
        ],
      });
    }

    console.log('✅ HF_TOKEN is set:', HF_TOKEN.slice(0, 10) + '...');

    // ── 3. Fetch both images ────────────────────────────────────────────────
    console.log('📥 Fetching model and garment images...');

    let modelBuffer, garmentBuffer;
    try {
      const [modelRes, garmentRes] = await Promise.all([
        fetchWithTimeout(modelImageUrl, {}, 15000),
        fetchWithTimeout(garmentImageUrl, {}, 15000),
      ]);

      if (!modelRes.ok) throw new Error(`Model image fetch failed with status ${modelRes.status}`);
      if (!garmentRes.ok) throw new Error(`Garment image fetch failed with status ${garmentRes.status}`);

      modelBuffer = Buffer.from(await modelRes.arrayBuffer());
      garmentBuffer = Buffer.from(await garmentRes.arrayBuffer());

      console.log(`✅ Images fetched — model: ${(modelBuffer.length / 1024).toFixed(1)}KB, garment: ${(garmentBuffer.length / 1024).toFixed(1)}KB`);
    } catch (fetchError) {
      console.error('❌ Image fetch error:', fetchError.message);
      return res.status(400).json({
        message: 'Failed to fetch one or both images. Ensure the URLs are publicly accessible.',
        error: fetchError.message,
      });
    }

    // ── 4. Convert to base64 ────────────────────────────────────────────────
    const modelBase64   = `data:image/jpeg;base64,${modelBuffer.toString('base64')}`;
    const garmentBase64 = `data:image/jpeg;base64,${garmentBuffer.toString('base64')}`;

    // ── 5. Call Gradio API with CORRECT payload ─────────────────────────────
    // IDM-VTON expects: [humanImage, garmentImage, description, is_checked, is_checked_crop, steps, seed]
    // humanImage must be a plain base64 data URI string (NOT an object)
    const GRADIO_URL = 'https://yisol-idm-vton.hf.space/run/predict';

    const payload = {
      fn_index: 0,
      data: [
        modelBase64,                          // human/model image (plain base64 string)
        garmentBase64,                        // garment image (plain base64 string)
        'Short Sleeve Round Neck T-shirts',   // garment description
        true,                                  // is_checked (use auto-mask)
        true,                                  // is_checked_crop (auto-crop)
        20,                                    // denoising steps (20 is fast, 30 is better quality)
        42,                                    // seed
      ],
    };

    console.log('📤 Sending request to IDM-VTON Gradio space...');

    let predictionRes;
    try {
      predictionRes = await fetchWithTimeout(
        GRADIO_URL,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${HF_TOKEN}`,
          },
          body: JSON.stringify(payload),
        },
        120000 // 2 minute timeout for AI processing
      );
    } catch (timeoutError) {
      console.error('❌ Request timed out:', timeoutError.message);
      return res.status(503).json({
        message: 'AI processing timed out. The Hugging Face space may be busy or asleep.',
        troubleshooting: [
          '1. Visit https://huggingface.co/spaces/yisol/IDM-VTON to wake the space',
          '2. Wait 1-2 minutes and try again',
        ],
      });
    }

    // ── 6. Handle API errors ────────────────────────────────────────────────
    if (!predictionRes.ok) {
      const errorText = await predictionRes.text();
      console.error(`❌ Gradio API error ${predictionRes.status}:`, errorText.slice(0, 300));

      if (predictionRes.status === 401) {
        return res.status(503).json({
          message: 'HuggingFace authentication failed. Your HF_TOKEN is invalid or expired.',
          troubleshooting: [
            '1. Go to https://huggingface.co/settings/tokens',
            '2. Delete the old token and create a new one',
            '3. Enable: Read repos + Inference Providers permissions',
            '4. Update HF_TOKEN in server/.env',
            '5. Restart the server',
          ],
        });
      }

      if (predictionRes.status === 500) {
        return res.status(503).json({
          message: 'IDM-VTON space returned an internal error.',
          possible_causes: [
            'Payload format mismatch',
            'Space is temporarily overloaded',
            'GPU quota exceeded on the free tier',
          ],
          troubleshooting: [
            '1. Check space status: https://huggingface.co/spaces/yisol/IDM-VTON',
            '2. Try again in a few minutes',
            '3. Check HF_TOKEN at /api/faltryon/check-token',
          ],
        });
      }

      if (predictionRes.status === 503) {
        return res.status(503).json({
          message: 'Hugging Face space is currently offline or sleeping.',
          troubleshooting: [
            '1. Visit https://huggingface.co/spaces/yisol/IDM-VTON',
            '2. Click "Wake up" if the space is sleeping',
            '3. Try again after 1-2 minutes',
          ],
        });
      }

      return res.status(500).json({
        message: `Gradio API returned an unexpected error: ${predictionRes.status}`,
        error: errorText.slice(0, 300),
      });
    }

    // ── 7. Parse response ───────────────────────────────────────────────────
    let result;
    try {
      result = await predictionRes.json();
    } catch (parseError) {
      console.error('❌ Failed to parse Gradio response:', parseError.message);
      return res.status(503).json({
        message: 'AI service returned an unreadable response. Try again.',
        error: parseError.message,
      });
    }

    console.log('✅ Prediction complete! Result structure:', {
      hasData: !!result?.data,
      dataLength: Array.isArray(result?.data) ? result.data.length : 'not an array',
      firstItemType: result?.data?.[0] ? typeof result.data[0] : 'none',
    });

    // ── 8. Extract result image URL ─────────────────────────────────────────
    if (!result?.data || result.data.length === 0) {
      return res.status(500).json({ message: 'AI model returned no results. Try again.' });
    }

    const imageData = result.data[0];
    let resultImageUrl = null;

    if (typeof imageData === 'string' && imageData.startsWith('http')) {
      resultImageUrl = imageData;
    } else if (typeof imageData === 'object' && imageData !== null) {
      if (imageData.url)  resultImageUrl = imageData.url;
      else if (imageData.path) resultImageUrl = imageData.path;
      else if (imageData.name) resultImageUrl = `https://yisol-idm-vton.hf.space/file=${imageData.name}`;
    }

    console.log('🖼️  Result image URL:', resultImageUrl);

    if (!resultImageUrl) {
      return res.status(500).json({
        message: 'Could not extract a result image from the AI response.',
        debug: JSON.stringify(imageData).slice(0, 200),
      });
    }

    // ── 9. Upload result to Cloudinary ──────────────────────────────────────
    try {
      console.log('📤 Uploading result to Cloudinary...');
      const resultRes = await fetchWithTimeout(resultImageUrl, {}, 30000);

      if (!resultRes.ok) throw new Error(`Failed to fetch result image: ${resultRes.status}`);

      const resultBuffer = Buffer.from(await resultRes.arrayBuffer());
      const cloudinaryUrl = await uploadBufferToCloudinary(resultBuffer);

      console.log('✅ Uploaded to Cloudinary:', cloudinaryUrl);
      return res.status(200).json({
        resultUrl: cloudinaryUrl,
        message: 'Virtual try-on completed successfully!',
      });
    } catch (uploadError) {
      // Fallback: return temporary Gradio URL
      console.warn('⚠️ Cloudinary upload failed, returning temporary URL:', uploadError.message);
      return res.status(200).json({
        resultUrl: resultImageUrl,
        message: 'Try-on generated (temporary URL — download soon).',
        warning: 'Image URL may expire in ~2 hours. Save it now.',
      });
    }

  } catch (error) {
    console.error('❌ Fatal error in /generate:', error);
    res.status(500).json({
      message: 'Unexpected server error in virtual try-on service.',
      error: error.message,
    });
  }
});

module.exports = router;

