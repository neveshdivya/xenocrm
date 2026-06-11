'use client';

import { useState } from 'react';
import { Mail, Lock, User, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Auth({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('demo@shopperflow.ai');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    const payload = isLogin ? { email, password } : { name, email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const useDemoCredentials = () => {
    setEmail('demo@shopperflow.ai');
    setPassword('password123');
    setIsLogin(true);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 relative bg-slate-50">
      {/* Background glow effects */}
      <div className="absolute w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px] top-1/4 left-1/4 -z-10 animate-pulse-glow"></div>
      <div className="absolute w-[300px] h-[300px] bg-purple-500/10 rounded-full blur-[80px] bottom-1/4 right-1/4 -z-10"></div>

      <div className="w-full max-w-md glass-panel p-8 relative overflow-hidden">
        {/* Top header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center mb-3 shadow-lg shadow-indigo-500/20 flex-shrink-0">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 mb-1">
            Shopper<span className="bg-gradient-to-r from-indigo-600 to-purple-650 bg-clip-text text-transparent">Flow AI</span>
          </h1>
          <p className="text-slate-500 text-sm text-center font-medium">
            AI-first Shopper Engagement Platform & CRM
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-rose-50 border border-rose-250 rounded-lg text-rose-700 text-sm text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="flex flex-col">
              <label className="text-slate-650 text-xs font-bold uppercase tracking-wider mb-1">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Alex Mercer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 glass-input bg-white text-sm border-slate-200 text-slate-800 placeholder-slate-400"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col">
            <label className="text-slate-655 text-xs font-bold uppercase tracking-wider mb-1">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                placeholder="demo@shopperflow.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 glass-input bg-white text-sm border-slate-200 text-slate-800 placeholder-slate-400"
              />
            </div>
          </div>

          <div className="flex flex-col">
            <div className="flex justify-between items-center mb-1">
              <label className="text-slate-655 text-xs font-bold uppercase tracking-wider">Password</label>
              {isLogin && (
                <button type="button" className="text-xs text-indigo-600 hover:text-indigo-700 font-bold transition-colors">
                  Forgot?
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 glass-input bg-white text-sm border-slate-200 text-slate-800 placeholder-slate-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 glow-btn flex items-center justify-center gap-2 cursor-pointer font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : (
              <>
                {isLogin ? 'Sign In to Workspace' : 'Create Marketer Account'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500 font-medium">
          {isLogin ? (
            <>
              New to ShopperFlow?{' '}
              <button
                onClick={() => setIsLogin(false)}
                className="text-indigo-650 hover:text-indigo-850 font-bold underline underline-offset-4 cursor-pointer"
              >
                Sign up free
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                onClick={() => setIsLogin(true)}
                className="text-indigo-655 hover:text-indigo-855 font-bold underline underline-offset-4 cursor-pointer"
              >
                Log in
              </button>
            </>
          )}
        </div>

        {/* Demo login callout */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col items-center">
          <button
            onClick={useDemoCredentials}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 rounded-lg text-indigo-750 text-xs font-semibold transition-all cursor-pointer shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Use Demo Account Credentials</span>
          </button>
        </div>
      </div>
    </div>
  );
}
