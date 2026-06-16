import express from 'express';
import { authenticateUser, requireRole } from '../middleware/auth.js';
import * as whatsapp from '../services/whatsapp.js';

const router = express.Router();

/**
 * @route   POST /api/notifications/whatsapp
 * @desc    Send custom WhatsApp notification (Admin only)
 * @access  Private (Admin)
 */
router.post('/whatsapp', authenticateUser, requireRole(['admin']), async (req, res) => {
  const { phone, message } = req.body;

  if (!phone || !message) {
    return res.status(400).json({ error: 'Missing recipient phone number or message content' });
  }

  try {
    const result = await whatsapp.sendWhatsApp(phone, message);
    return res.json({
      message: 'WhatsApp notification processed',
      result
    });
  } catch (err) {
    console.error('Error sending custom WhatsApp:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
