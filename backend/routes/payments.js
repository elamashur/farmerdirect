const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { authMiddleware } = require('../middleware/auth');

router.post('/create-bill', authMiddleware, async (req, res) => {
  const { order_id } = req.body;
  res.json({ mock: true, bill_url: `http://localhost:3000/mock-pay?order=${order_id}`, bill_id: `MOCK_${order_id}` });
});

router.post('/callback', async (req, res) => {
  res.json({ received: true });
});

router.get('/status/:billId', authMiddleware, async (req, res) => {
  res.json({ paid: false, bill_id: req.params.billId });
});

module.exports = router;