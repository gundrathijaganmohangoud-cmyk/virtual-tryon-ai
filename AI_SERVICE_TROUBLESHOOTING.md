# 🤖 AI Try-On Service - Troubleshooting Guide

## Current Issue: Gradio API 500 Error

The AI service is returning a **500 Internal Server Error**. This typically means one of the following:

### ⚠️ Most Likely: Invalid or Expired HF_TOKEN

The HuggingFace token in your `.env` file is either:
- ❌ Invalid/doesn't exist
- ❌ Expired
- ❌ Doesn't have the right permissions

### 🔧 How to Fix

#### Step 1: Create/Update Your HF_TOKEN
1. Go to: https://huggingface.co/settings/tokens
2. Click **"New token"** button
3. Give it a name (e.g., "Virtual Try-On")
4. Choose **"Read"** permission (minimum required)
5. Click **"Create token"**
6. Copy the token (starts with `hf_`)

#### Step 2: Update Your .env File
```env
HF_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```
⚠️ Make sure it starts with `hf_`

#### Step 3: Restart Your Server
```bash
# Stop the server (Ctrl+C)
# Then restart:
npm start
```

#### Step 4: Test the Token
Visit this endpoint to verify your token is working:
```
http://localhost:5000/api/faltryon/check-token
```

You should see:
```json
{
  "has_token": true,
  "is_valid": true,
  "token_preview": "hf_xxxxxx...",
  "help": "Token looks valid"
}
```

### 🏥 Check Full Health Status
```
http://localhost:5000/api/faltryon/health
```

This will show:
- ✅ HF_TOKEN configured
- ✅ Cloudinary configured
- ✅ Gradio space accessible

---

## Other Possible Issues

### Issue 1: Gradio Space Temporarily Down
**Error**: Still getting 500 after fixing token

**Solution**: 
- Wait 5-10 minutes
- Check space status: https://huggingface.co/spaces/yisol/IDM-VTON
- Try again

### Issue 2: Payload Format Issue
**Error**: 500 error even with valid token

**Solution**:
- The Gradio API might have changed its expected input format
- Check the Gradio space documentation
- May need to adjust the payload in `server/routes/faltryon.js`

### Issue 3: Rate Limited
**Error**: 429 Too Many Requests

**Solution**:
- Wait 1-5 minutes before trying again
- Don't make multiple requests in quick succession
- Consider adding request queue or cooldown

---

## How to Verify Everything Works

1. **Check Token**: `/api/faltryon/check-token` → should show `is_valid: true`
2. **Check Health**: `/api/faltryon/health` → should show `status: healthy`
3. **Login**: Create account and login
4. **Upload Photo**: Go to Try-On page and upload a photo
5. **Generate Try-On**: Click "Generate" and wait 30 seconds
6. **Check Console**: Look for `✅ AI prediction complete!`

---

## Debug Checklist

- [ ] HF_TOKEN is set in `.env` file
- [ ] HF_TOKEN starts with `hf_`
- [ ] HF_TOKEN is valid (not expired)
- [ ] Server has been restarted after changing .env
- [ ] Browser console shows no 401 errors
- [ ] `/api/faltryon/check-token` returns `is_valid: true`
- [ ] Images are uploading successfully (check photo upload step)

---

## Common Error Messages and Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| 500 Internal Server Error | Invalid HF_TOKEN | Update HF_TOKEN from huggingface.co |
| 401 Unauthorized | Token doesn't exist | Create new token at huggingface.co |
| 503 Service Unavailable | Gradio space offline | Wait and try again |
| 429 Too Many Requests | Rate limited | Wait 1-5 minutes |
| Timeout | Service slow | Increase timeout or try later |

---

## How to Report Issues

If you still have problems:
1. Check `/api/faltryon/check-token` response
2. Check `/api/faltryon/health` response
3. Open browser DevTools (F12) → Network tab
4. Share the server console output
5. Share the error response from `/api/faltryon/generate`

---

**Last Updated**: May 2026
**Related File**: `server/routes/faltryon.js`
