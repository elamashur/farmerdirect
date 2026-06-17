const express = require('express');
const router = express.Router();

router.post('/whatsapp', async (req, res) => {
  console.log('[WhatsApp MOCK]', req.body);
  res.json({ success: true, mock: true });
});

module.exports = router;