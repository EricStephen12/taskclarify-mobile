import { supabase } from './supabase';

const FREE_LIMIT = 5;

export interface UsageInfo {
  isPro: boolean;
  used: number;
  limit: number;
  remaining: number;
}

export async function checkUsage(): Promise<UsageInfo> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { isPro: false, used: 0, limit: FREE_LIMIT, remaining: FREE_LIMIT };
    }

    // Check if user is pro
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_pro')
      .eq('id', user.id)
      .single();

    const isPro = profile?.is_pro || false;

    if (isPro) {
      return { isPro: true, used: 0, limit: Infinity, remaining: Infinity };
    }

    // Get current month usage
    const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
    
    const { data: usage } = await supabase
      .from('usage_tracking')
      .select('count')
      .eq('user_id', user.id)
      .eq('month', currentMonth)
      .single();

    const used = usage?.count || 0;
    const remaining = Math.max(0, FREE_LIMIT - used);

    return { isPro: false, used, limit: FREE_LIMIT, remaining };
  } catch (error) {
    console.error('Usage check error:', error);
    return { isPro: false, used: 0, limit: FREE_LIMIT, remaining: FREE_LIMIT };
  }
}

export async function incrementUsage(): Promise<{ success: boolean; limitReached?: boolean; used?: number; remaining?: number }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false };
    }

    // Check if user is pro
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_pro')
      .eq('id', user.id)
      .single();

    const isPro = profile?.is_pro || false;

    // Pro users have unlimited usage
    if (isPro) {
      return { success: true };
    }

    const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
    
    // Check current usage
    const { data: existingUsage } = await supabase
      .from('usage_tracking')
      .select('count')
      .eq('user_id', user.id)
      .eq('month', currentMonth)
      .single();

    const currentCount = existingUsage?.count || 0;

    // Check if limit reached
    if (currentCount >= FREE_LIMIT) {
      return { 
        success: false, 
        limitReached: true,
        used: currentCount,
        remaining: 0
      };
    }

    // Upsert usage record
    const { error: upsertError } = await supabase
      .from('usage_tracking')
      .upsert({
        user_id: user.id,
        month: currentMonth,
        count: currentCount + 1
      }, {
        onConflict: 'user_id,month'
      });

    if (upsertError) {
      console.error('Usage upsert error:', upsertError);
      return { success: false };
    }

    return { 
      success: true,
      used: currentCount + 1,
      remaining: FREE_LIMIT - currentCount - 1
    };
  } catch (error) {
    console.error('Usage increment error:', error);
    return { success: false };
  }
}

export async function getSubscriptionStatus(): Promise<{ isPro: boolean; subscriptionId?: string; status?: string }> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { isPro: false };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_pro, subscription_id, subscription_status')
      .eq('id', user.id)
      .single();

    return {
      isPro: profile?.is_pro || false,
      subscriptionId: profile?.subscription_id,
      status: profile?.subscription_status
    };
  } catch (error) {
    console.error('Subscription check error:', error);
    return { isPro: false };
  }
}
