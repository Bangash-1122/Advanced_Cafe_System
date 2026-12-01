import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Coffee, Lock, Mail, Sparkles, ArrowRight } from 'lucide-react';
import { authApi } from '../api/auth.api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';

export function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail, loginPassword) => {
    setLoading(true);
    try {
      const res = await authApi.login({
        email: (loginEmail || email).trim().toLowerCase(),
        password: loginPassword || password,
      });
      setAuth(res.data.user, res.data.token);
      toast.success(`Welcome back, ${res.data.user.name}!`);

      const role = (res.data.user.role || '').toUpperCase();
      if (role === 'KITCHEN') navigate('/kitchen');
      else if (role === 'WAITER') navigate('/waiter');
      else if (role === 'CASHIER') navigate('/billing');
      else navigate('/dashboard');
    } catch (err) {
      toast.error('Authentication Failed', {
        description: err.response?.data?.message || 'Check email and password (default: password123)',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  const handleQuickLogin = (roleEmail) => {
    setEmail(roleEmail);
    setPassword('password123');
    performLogin(roleEmail, 'password123');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface-dark relative">
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 border border-slate-800 shadow-glass relative z-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-amber-500 mx-auto flex items-center justify-center shadow-glow-amber mb-4">
            <Coffee className="w-7 h-7 text-slate-950 font-bold" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Café Luxe Portal</h1>
          <p className="text-xs text-slate-400 mt-1">Staff Access & Operations Workspace</p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <Input
            label="Staff Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. owner@cafe.com"
            required
          />

          <div>
            <Input
              label="Security Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Default password for all staff roles: <span className="text-amber-400 font-bold">password123</span>
            </p>
          </div>

          <Button type="submit" loading={loading} className="w-full py-3 font-bold mt-2">
            Authenticate & Open Workspace
          </Button>
        </form>

        {/* Quick Demo Access Buttons with 1-Click Instant Login */}
        <div className="mt-8 pt-6 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>1-Click Instant Role Login:</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('owner@cafe.com')}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-left transition-all active:scale-[0.98] group"
            >
              <div className="font-bold text-white flex items-center justify-between">
                <span>Owner</span>
                <ArrowRight className="w-3 h-3 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-[10px] text-slate-500">owner@cafe.com</div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('manager@cafe.com')}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-left transition-all active:scale-[0.98] group"
            >
              <div className="font-bold text-white flex items-center justify-between">
                <span>Manager</span>
                <ArrowRight className="w-3 h-3 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-[10px] text-slate-500">manager@cafe.com</div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('kitchen@cafe.com')}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-left transition-all active:scale-[0.98] group"
            >
              <div className="font-bold text-white flex items-center justify-between">
                <span>Kitchen</span>
                <ArrowRight className="w-3 h-3 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-[10px] text-slate-500">kitchen@cafe.com</div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('waiter@cafe.com')}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-left transition-all active:scale-[0.98] group"
            >
              <div className="font-bold text-white flex items-center justify-between">
                <span>Waiter</span>
                <ArrowRight className="w-3 h-3 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-[10px] text-slate-500">waiter@cafe.com</div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('cashier@cafe.com')}
              className="col-span-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-left transition-all active:scale-[0.98] group"
            >
              <div className="font-bold text-white flex items-center justify-between">
                <span>Cashier</span>
                <ArrowRight className="w-3 h-3 text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="text-[10px] text-slate-500">cashier@cafe.com (Table Billing & Day Closing)</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
