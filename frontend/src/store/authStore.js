import { create } from 'zustand';
import supabase from '../lib/supabaseClient';

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: true,
  error: null,

  initialize: async () => {
    set({ loading: true, error: null });
    try {
      // 1. Check current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      if (session) {
        set({ user: session.user });
        await get().fetchProfile(session.user.id);
      } else {
        set({ user: null, profile: null, loading: false });
      }

      // 2. Set up auth listener for real-time auth changes
      supabase.auth.onAuthStateChange(async (event, currentSession) => {
        console.log(`Auth state change: ${event}`);
        if (currentSession) {
          set({ user: currentSession.user });
          await get().fetchProfile(currentSession.user.id);
        } else {
          set({ user: null, profile: null, loading: false });
        }
      });
    } catch (err) {
      console.error('Error during auth store initialization:', err);
      set({ error: err.message, loading: false });
    }
  },

  fetchProfile: async (userId) => {
    try {
      // Fetch user profile from the profiles table
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // If error is profile not found, maybe onboarding is required
        console.warn('Profile not found for authenticated user, onboarding may be required.');
        set({ profile: null, loading: false });
        return;
      }

      let farmerProfile = null;
      if (profile.role === 'farmer') {
        const { data: farmerData } = await supabase
          .from('farmer_profiles')
          .select('*')
          .eq('id', userId)
          .single();
        farmerProfile = farmerData;
      }

      set({ 
        profile: { ...profile, farmer_profile: farmerProfile }, 
        loading: false 
      });
    } catch (err) {
      console.error('Error fetching profile:', err);
      set({ error: err.message, loading: false });
    }
  },

  loginWithOtp: async (email) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          // Point back to login or dashboard
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (error) throw error;
      set({ loading: false });
      return { success: true };
    } catch (err) {
      console.error('Error in loginWithOtp:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  registerProfile: async (profileData) => {
    set({ loading: true, error: null });
    const { id, role, fullName, phone, businessName, state, referredBy } = profileData;

    try {
      // 1. Insert to profiles
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          id,
          role,
          full_name: fullName,
          phone,
          business_name: businessName,
          state,
          referred_by: referredBy || null,
          verified: false
        })
        .select()
        .single();

      if (profileError) throw profileError;

      let farmerProfile = null;
      // 2. If farmer, insert to farmer_profiles
      if (role === 'farmer') {
        const { data: farmerData, error: farmerError } = await supabase
          .from('farmer_profiles')
          .insert({
            id,
            farm_name: profileData.farmName || businessName,
            farm_location: profileData.farmLocation || state,
            farm_type: profileData.farmType || 'mixed',
            description: profileData.farmDescription || '',
            avatar_url: profileData.avatarUrl || '',
            banner_url: profileData.bannerUrl || '',
            rating: 5.0,
            total_orders: 0,
            is_active: true
          })
          .select()
          .single();

        if (farmerError) throw farmerError;
        farmerProfile = farmerData;
      }

      set({ 
        profile: { ...profile, farmer_profile: farmerProfile }, 
        loading: false 
      });
      return { success: true };
    } catch (err) {
      console.error('Error in registerProfile:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  updateProfile: async (updates) => {
    const { user, profile } = get();
    if (!user || !profile) return { success: false, error: 'Not logged in' };

    set({ loading: true, error: null });
    try {
      // Split into profiles and farmer_profiles update if role is farmer
      const profileUpdates = {
        full_name: updates.full_name,
        phone: updates.phone,
        business_name: updates.business_name,
        state: updates.state
      };

      const { data: updatedProfile, error: pError } = await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('id', user.id)
        .select()
        .single();

      if (pError) throw pError;

      let updatedFarmerProfile = null;
      if (profile.role === 'farmer' && profile.farmer_profile) {
        const farmerUpdates = {
          farm_name: updates.farm_name || updates.business_name,
          farm_location: updates.farm_location,
          farm_type: updates.farm_type,
          description: updates.description,
          avatar_url: updates.avatar_url,
          banner_url: updates.banner_url,
          is_active: updates.is_active !== undefined ? updates.is_active : true
        };

        const { data: fProfile, error: fError } = await supabase
          .from('farmer_profiles')
          .update(farmerUpdates)
          .eq('id', user.id)
          .select()
          .single();

        if (fError) throw fError;
        updatedFarmerProfile = fProfile;
      }

      set({
        profile: { ...updatedProfile, farmer_profile: updatedFarmerProfile },
        loading: false
      });
      return { success: true };
    } catch (err) {
      console.error('Error updating profile:', err);
      set({ error: err.message, loading: false });
      return { success: false, error: err.message };
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      set({ user: null, profile: null, loading: false });
    } catch (err) {
      console.error('Error signing out:', err);
      set({ error: err.message, loading: false });
    }
  }
}));
