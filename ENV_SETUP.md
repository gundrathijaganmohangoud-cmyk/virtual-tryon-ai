# Environment Variables Setup Guide

## 🔧 Server Environment Variables (Render)

Copy these EXACT names to your Render dashboard → Environment:

```
PORT=5000
NODE_ENV=production

# MongoDB (Choose ONE of these naming conventions)
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/virtual-tryon?retryWrites=true&w=majority
# OR if Render uses different naming:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/virtual-tryon?retryWrites=true&w=majority

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key_2024_change_this

# Cloudinary Image Upload
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Hugging Face AI Model Token
HF_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# FAL.ai (Alternative/Backup AI service)
FAL_API_KEY=your_fal_api_key_here
```

---

## 📋 Environment Variable Descriptions

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `PORT` | Server port | `5000` | ✅ |
| `NODE_ENV` | Environment | `production` or `development` | ✅ |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://...` | ✅ |
| `JWT_SECRET` | Secret for JWT tokens | Any long random string | ✅ |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name | From cloudinary.com/console | ✅ |
| `CLOUDINARY_API_KEY` | Cloudinary API Key | From cloudinary.com/console | ✅ |
| `CLOUDINARY_API_SECRET` | Cloudinary API Secret | From cloudinary.com/console | ✅ |
| `HF_TOKEN` | Hugging Face API token | Must start with `hf_` | ✅ |
| `FAL_API_KEY` | FAL.ai API key (backup) | Alternative AI service | ❌ Optional |

---

## 🚀 Getting Your Credentials

### MongoDB URI
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a project and cluster
3. Click "Connect" → "Drivers"
4. Copy connection string: `mongodb+srv://username:password@...`

### Cloudinary
1. Go to [Cloudinary Console](https://cloudinary.com/console)
2. Copy **Cloud Name**, **API Key**, and **API Secret**

### Hugging Face Token
1. Go to [HuggingFace Settings → Tokens](https://huggingface.co/settings/tokens)
2. Click "New token"
3. Set to "Read" access
4. Copy token (starts with `hf_`)

### FAL.ai Key (Optional Backup)
1. Go to [FAL.ai](https://fal.ai)
2. Sign up and create API key
3. Copy key

---

## ⚠️ Critical Warnings

1. **NEVER commit `.env` to GitHub** - It contains secrets
2. **Use MONGO_URI (not MONGODB_URI)** in your code - Render may use either
3. **HF_TOKEN must start with `hf_`** - Otherwise authentication fails
4. **Regenerate secrets after testing** - Don't use sample keys in production

---

## ✅ Verification Checklist

Before deploying:

- [ ] All 9 variables are set in Render Environment
- [ ] `MONGO_URI` has valid MongoDB connection string
- [ ] `HF_TOKEN` starts with `hf_`
- [ ] `CLOUDINARY_CLOUD_NAME` is set (check console.cloudinary.com)
- [ ] `JWT_SECRET` is a long random string
- [ ] All secrets are rotated (not from this document)
- [ ] Test `/api/faltryon/health` endpoint returns 200

