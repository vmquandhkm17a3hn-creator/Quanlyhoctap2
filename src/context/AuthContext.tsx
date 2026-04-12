  import React, { createContext, useContext, useEffect, useState } from 'react';
  import type { User as SupaUser, Session } from '@supabase/supabase-js';
  import { supabase } from '../lib/supabase';
  import type { User } from '../types';

  interface AuthCtx {
    session:  Session | null;
    supaUser: SupaUser | null;
    profile:  User | null;
    loading:  boolean;
    signIn:   (email: string, password: string) => Promise<string | null>;
    signUp:   (email: string, password: string, fullName: string) => Promise<string | null>;
    signOut:  () => Promise<void>;
    updateProfile: (data: Partial<User>) => Promise<void>;
  }

  const AuthContext = createContext<AuthCtx>({} as AuthCtx);
  export const useAuth = () => useContext(AuthContext);

  export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [session,  setSession]  = useState<Session | null>(null);
    const [supaUser, setSupaUser] = useState<SupaUser | null>(null);
    const [profile,  setProfile]  = useState<User | null>(null);
    const [loading,  setLoading]  = useState(true);

    async function fetchProfile(uid: string) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single();
      if (data) setProfile(data as User);
    }

    useEffect(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setSupaUser(session?.user ?? null);
        if (session?.user) fetchProfile(session.user.id);
        setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
        setSession(session);
        setSupaUser(session?.user ?? null);
        if (session?.user) fetchProfile(session.user.id);
        else setProfile(null);
      });

      return () => subscription.unsubscribe();
    }, []);

    async function signIn(email: string, password: string): Promise<string | null> {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error?.message ?? null;
    }

    async function signUp(email: string, password: string, fullName: string): Promise<string | null> {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName } },
      });
      return error?.message ?? null;
    }

    async function signOut() {
      await supabase.auth.signOut();
    }

    async function updateProfile(data: Partial<User>) {
      if (!supaUser) return;
      await supabase.from('profiles').update(data).eq('id', supaUser.id);
      setProfile(prev => prev ? { ...prev, ...data } : prev);
    }

    return (
      <AuthContext.Provider value={{ session, supaUser, profile, loading, signIn, signUp, signOut, updateProfile }}>
        {children}
      </AuthContext.Provider>
    );
  }
