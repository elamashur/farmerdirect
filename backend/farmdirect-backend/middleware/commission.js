const supabase = require('../services/supabase');

const COMMISSION_RATE = 0.08;
const REFERRAL_SHARE = 0.20; // 20% of platform commission goes to referrer

async function processCommission(orderId) {
  const { data: order, error } = await supabase
    .from('orders')
    .select('*, profiles!buyer_id(referred_by)')
    .eq('id', orderId)
    .single();

  if (error || !order) throw new Error('Order not found');

  const commission = parseFloat((order.total_amount * COMMISSION_RATE).toFixed(2));
  const farmerPayout = parseFloat((order.total_amount - commission).toFixed(2));

  // Update order with commission breakdown
  await supabase
    .from('orders')
    .update({
      commission_amount: commission,
      farmer_payout: farmerPayout,
      payment_status: 'paid'
    })
    .eq('id', orderId);

  // Record transaction
  await supabase.from('transactions').insert({
    order_id: orderId,
    amount: order.total_amount,
    commission,
    farmer_payout: farmerPayout,
    payment_method: 'fpx',
    status: 'completed'
  });

  // Handle referral commission if buyer was referred
  const referralCode = order.profiles?.referred_by;
  if (referralCode) {
    const { data: referrer } = await supabase
      .from('profiles')
      .select('id')
      .eq('referral_code', referralCode)
      .single();

    if (referrer) {
      const referralCommission = parseFloat((commission * REFERRAL_SHARE).toFixed(2));
      await supabase.from('referrals').insert({
        referrer_id: referrer.id,
        referred_id: order.buyer_id,
        commission_earned: referralCommission,
        order_id: orderId
      });
    }
  }

  return { commission, farmerPayout };
}

module.exports = { processCommission, COMMISSION_RATE };
