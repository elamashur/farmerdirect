const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { sendWhatsApp } = require('../services/whatsapp');

// Manual WhatsApp send (admin use)
router.post('/whatsapp', authMiddleware, async (req, res) => {
  try {
    if (req.profile?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }

    const { phone, message } = req.body;
    if (!phone || !message) return res.status(400).json({ error: 'phone and message required' });

    const result = await sendWhatsApp(phone, message);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
