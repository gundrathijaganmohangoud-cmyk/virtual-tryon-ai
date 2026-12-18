const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {upload} = require('../config/cloudinary');
router.post('/upload-photo', protect, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No photo uploaded' });
    }
    res.status(200).json({
      message: 'Photo uploaded successfully',
      photoUrl: req.file.path,
    });
  } catch (error) {
    res.status(500).json({ message: 'Request failed' });
  }
});

module.exports = router;
