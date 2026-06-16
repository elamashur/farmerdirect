import { supabaseAdmin } from './auth.js';

/**
 * Recalculates commission, handles payouts, updates order status and payments,
 * records transaction logs, and calculates referral bonuses.
 * 
 * Commission details:
 * - Platform commission: 8% of total order amount.
 * - Farmer payout: 92% of total order amount.
 * - Referral payout: If the buyer has a referral (referred_by code), 20% of the platform commission (i.e. 1.6% of total amount)
 *   goes to the referrer.
 * 
 * @param {string} orderId - UUID of the order
 * @param {string} billplzTransactionId - Billplz payment transaction ID
 * @returns {Promise<object>} commission results
 */
export async function processOrderCommissionAndPayout(orderId, billplzTransactionId = '') {
  try {
    console.log(`Processing commission and payout for order: ${orderId}`);

    // 1. Fetch order details with buyer profile info to check referral
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select(`
        *,
        profiles:buyer_id (
          id,
          full_name,
          referred_by
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      throw new Error(`Order not found or database error: ${orderError?.message || 'Unknown'}`);
    }

    const totalAmount = parseFloat(order.total_amount);
    
    // 2. Calculate commission and payout
    const COMMISSION_RATE = 0.08; // 8%
    const REFERRAL_COMMISSION_RATE = 0.20; // 20% of the 8% commission

    const commissionAmount = Math.round(totalAmount * COMMISSION_RATE * 100) / 100;
    const farmerPayout = Math.round((totalAmount - commissionAmount) * 100) / 100;

    console.log(`Calculated totals - Gross: RM${totalAmount}, Commission (8%): RM${commissionAmount}, Farmer Payout: RM${farmerPayout}`);

    // 3. Update orders table with payment status 'paid' and calculated numbers
    const { error: updateOrderError } = await supabaseAdmin
      .from('orders')
      .update({
        payment_status: 'paid',
        commission_amount: commissionAmount,
        farmer_payout: farmerPayout,
      })
      .eq('id', orderId);

    if (updateOrderError) {
      throw new Error(`Failed to update order payouts: ${updateOrderError.message}`);
    }

    // 4. Update or Insert Transaction record
    // Check if transaction exists
    const { data: existingTx, error: txCheckError } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('order_id', orderId)
      .maybeSingle();

    if (txCheckError) {
      console.error('Error checking transactions:', txCheckError.message);
    }

    let txResult;
    if (existingTx) {
      const { data, error } = await supabaseAdmin
        .from('transactions')
        .update({
          amount: totalAmount,
          commission: commissionAmount,
          farmer_payout: farmerPayout,
          billplz_transaction_id: billplzTransactionId,
          status: 'completed',
        })
        .eq('id', existingTx.id)
        .select()
        .single();
      
      txResult = { data, error };
    } else {
      const { data, error } = await supabaseAdmin
        .from('transactions')
        .insert({
          order_id: orderId,
          amount: totalAmount,
          commission: commissionAmount,
          farmer_payout: farmerPayout,
          payment_method: 'fpx',
          billplz_transaction_id: billplzTransactionId,
          status: 'completed',
        })
        .select()
        .single();
      
      txResult = { data, error };
    }

    if (txResult.error) {
      console.error(`Failed to record transaction log: ${txResult.error.message}`);
    }

    // 5. Handle Referrals
    let referralCommissionPaid = 0;
    const referredByCode = order.profiles?.referred_by;

    if (referredByCode) {
      console.log(`Order buyer has referral code: ${referredByCode}. Processing referral bonus...`);

      // Find referrer profile
      const { data: referrer, error: referrerError } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('referral_code', referredByCode)
        .single();

      if (referrerError || !referrer) {
        console.error(`Referrer with code ${referredByCode} not found or query error: ${referrerError?.message}`);
      } else {
        // Referral commission is 20% of the platform commission
        referralCommissionPaid = Math.round(commissionAmount * REFERRAL_COMMISSION_RATE * 100) / 100;

        // Log referral reward
        const { error: insertReferralError } = await supabaseAdmin
          .from('referrals')
          .insert({
            referrer_id: referrer.id,
            referred_id: order.buyer_id,
            commission_earned: referralCommissionPaid,
            order_id: orderId,
          });

        if (insertReferralError) {
          console.error(`Failed to record referral payout: ${insertReferralError.message}`);
        } else {
          console.log(`Successfully rewarded RM${referralCommissionPaid} to referrer: ${referrer.id}`);
        }
      }
    }

    return {
      orderId,
      grossAmount: totalAmount,
      commissionAmount,
      farmerPayout,
      referralCommissionPaid,
      success: true,
    };
  } catch (err) {
    console.error(`Error in processOrderCommissionAndPayout for order ${orderId}:`, err);
    throw err;
  }
}
