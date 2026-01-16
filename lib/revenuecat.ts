// RevenueCat removed - this file is now a stub
// Pro status is managed via Supabase only

export const ENTITLEMENT_ID = 'Taskclarify Pro';

export const PRODUCTS = {
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
  LIFETIME: 'lifetime',
} as const;

export async function initializeRevenueCat(): Promise<void> {
  console.log('RevenueCat: Not available (removed)');
}

export async function identifyUser(userId: string): Promise<any> {
  return null;
}

export async function logoutRevenueCat(): Promise<void> {
  // No-op
}

export async function getCustomerInfo(): Promise<any> {
  throw new Error('RevenueCat not available');
}

export async function checkProStatus(): Promise<boolean> {
  return false;
}

export async function getOfferings(): Promise<any> {
  return null;
}

export async function purchasePackage(pkg: any): Promise<{
  success: boolean;
  customerInfo?: any;
  error?: string;
}> {
  return { success: false, error: 'In-app purchases not available' };
}

export async function restorePurchases(): Promise<{
  success: boolean;
  isPro: boolean;
  customerInfo?: any;
  error?: string;
}> {
  return { success: false, isPro: false, error: 'In-app purchases not available' };
}

export function addCustomerInfoListener(
  callback: (customerInfo: any) => void
): () => void {
  return () => {};
}

export async function getManagementURL(): Promise<string | null> {
  return null;
}
