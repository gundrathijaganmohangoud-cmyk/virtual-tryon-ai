const express = require('express');
const router = express.Router();
const admin = require('../middleware/adminMiddleware');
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
const fetchWithTimeout = async (url, options = {}, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (!validImageUrl(url) && !(new URL(url).origin === 'https://yisol-idm-vton.hf.space')) throw new Error('Unsupported image URL');
    return await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeoutMs}ms`);
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

// ─── GET /api/faltryon/check-token ───────────────────────────────────────────
router.get('/check-token', protect, admin, async (req, res) => {
  try {
    const token = process.env.HF_TOKEN;
    const hasToken = !!token;
    const isValid = hasToken && token.startsWith('hf_');

    res.json({
      has_token: hasToken,
      is_valid: isValid,
      help: !isValid
        ? 'Go to https://huggingface.co/settings/tokens and create a new token, then set HF_TOKEN in .env'
        : 'Token looks valid',
    });
  } catch (error) {
    res.status(500).json({ error: 'Unavailable' });
  }
});

// ─── GET /api/faltryon/health ─────────────────────────────────────────────────
router.get('/health', protect, admin, async (req, res) => {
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
    res.status(500).json({ error: 'Unavailable' });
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
    if (![modelImageUrl, garmentImageUrl].every(validImageUrl)) {
      return res.status(400).json({ message: 'Image URLs must start with http/https.' });
    }

    // ── 2. Validate HF_TOKEN ────────────────────────────────────────────────
    const HF_TOKEN = process.env.HF_TOKEN;
    if (!HF_TOKEN || !HF_TOKEN.startsWith('hf_')) {
      console.error('Request failed');
      return res.status(500).json({
        message: 'Service unavailable',
        troubleshooting: [
          '1. Open server/.env',
          '2. Set HF_TOKEN=hf_yourtoken',
          '3. Restart the server',
        ],
      });
    }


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

      modelBuffer = await readImage(modelRes);
      garmentBuffer = await readImage(garmentRes);

      console.log(`✅ Images fetched — model: ${(modelBuffer.length / 1024).toFixed(1)}KB, garment: ${(garmentBuffer.length / 1024).toFixed(1)}KB`);
    } catch (fetchError) {
      console.error('Request failed');
      return res.status(400).json({
        message: 'Failed to fetch one or both images. Ensure the URLs are publicly accessible.',
        error: 'Unavailable',
      });
    }

    // ── 4. Call IDM-VTON via official Gradio client ─────────────────────────
    console.log('📤 Sending request to IDM-VTON via @gradio/client...');

    let result;
    try {
      const { Client } = await import('@gradio/client');

      const client = await Client.connect('yisol/IDM-VTON', {
        hf_token: HF_TOKEN,
      });

      const modelBlob = new Blob([modelBuffer], { type: 'image/jpeg' });
      const garmentBlob = new Blob([garmentBuffer], { type: 'image/jpeg' });

      result = await client.predict('/tryon', [
        {
          background: modelBlob,
          layers: [],
          composite: null,
        },
        garmentBlob,
        'Short Sleeve Round Neck T-shirts',
        true,
        true,
        20,
        42,
      ]);
    } catch (gradioError) {
      console.error('Request failed');
      return res.status(503).json({
        message: 'IDM-VTON try-on failed.',
        details: 'Unavailable',
        possible_causes: [
          'Space is sleeping (free HF Spaces spin down)',
          'Invalid endpoint or parameter names',
          'HF token missing/invalid for gated/private Space',
          'GPU quota exceeded on free tier',
        ],
        troubleshooting: [
          '1. Visit https://huggingface.co/spaces/yisol/IDM-VTON and Wake it up',
          '2. Run client.view_api() to confirm endpoint name and inputs',
          '3. Check /api/faltryon/check-token',
        ],
      });
    }

    console.log('✅ Prediction complete!', {
      hasData: !!result?.data,
      dataLength: Array.isArray(result?.data) ? result.data.length : 'not an array',
      firstItemType: result?.data?.[0] ? typeof result.data[0] : 'none',
    });

    // ── 5. Extract result image URL ─────────────────────────────────────────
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
        debug: 'Unavailable',
      });
    }

    // ── 6. Upload result to Cloudinary ──────────────────────────────────────
    try {
      console.log('📤 Uploading result to Cloudinary...');
      const resultRes = await fetchWithTimeout(resultImageUrl, {}, 30000);

      if (!resultRes.ok) throw new Error(`Failed to fetch result image: ${resultRes.status}`);

      const resultBuffer = await readImage(resultRes);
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
    console.error('Request failed');
    res.status(500).json({
      message: 'Unexpected server error in virtual try-on service.',
      error: 'Unavailable',
    });
  }
});

function validImageUrl(value) {
 try { const u = new URL(value); return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com' && !u.port && !u.username && !u.password && u.pathname.startsWith('/' + process.env.CLOUDINARY_CLOUD_NAME + '/image/upload/'); } catch { return false; }
}
async function readImage(response) {
 const chunks=[]; let size=0;
 for await (const chunk of response.body) { size+=chunk.length; if(size>5*1024*1024) throw new Error('Image too large'); chunks.push(chunk); }
 return Buffer.concat(chunks);
}
module.exports = router;
