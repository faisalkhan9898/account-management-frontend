import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { LogIn, Mail, Lock, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import { loginSuccess, setLoading, setError } from '../store/slices/authSlice';
import { loginUser } from '../api/auth';
import loginBg from '../assets/login-bg.png';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(setLoading());

    try {
      const { data } = await loginUser(formData);
      dispatch(loginSuccess({ user: data, token: data.token }));
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed';
      dispatch(setError(message));
      toast.error(message);
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-[#020617] font-sans selection:bg-primary-500/30">
      {/* Left side: Premium Image/Brand Section */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden group">
        {/* Abstract Background Image */}
        <div className="absolute inset-0 transition-transform duration-1000 group-hover:scale-105">
          <img 
            src={loginBg} 
            alt="Finance Management" 
            className="w-full h-full object-cover"
          />
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent mix-blend-multiply" />
          <div className="absolute inset-0 bg-primary-900/20 mix-blend-overlay" />
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 w-full flex flex-col justify-between p-16">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 shadow-lg shadow-primary-500/30 backdrop-blur-md">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white tracking-wide">FinManage</span>
          </div>

          <div className="max-w-md">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md mb-6">
              <span className="flex h-2 w-2 rounded-full bg-primary-400 animate-pulse"></span>
              <span className="text-xs font-medium text-slate-200">System Active v2.0</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-6 tracking-tight">
              Manage your <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-blue-400">finances</span> with absolute precision.
            </h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              Experience the next generation of financial management. Secure, powerful, and beautifully designed for modern businesses.
            </p>
          </div>
          
          <div className="flex items-center gap-4 text-sm text-slate-400">
            <span>© 2026 FinManage Inc.</span>
            <span>•</span>
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          </div>
        </div>
      </div>

      {/* Right side: Login Form Section */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative overflow-hidden bg-gradient-to-br from-slate-950 to-slate-900">
        
        {/* Subtle background glows */}
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-primary-900/20 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-blue-900/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="w-full max-w-md relative z-10">
          
          <div className="mb-10 text-center lg:text-left">
            <div className="lg:hidden mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-blue-600 shadow-xl shadow-primary-500/20">
              <LogIn className="h-7 w-7 text-white" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-white mb-2">Welcome Back</h2>
            <p className="text-slate-400">Please enter your credentials to access your dashboard</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2 group">
              <label className="text-sm font-medium text-slate-300 group-focus-within:text-primary-400 transition-colors">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-500 group-focus-within:text-primary-400 transition-colors" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="block w-full rounded-xl border border-slate-700/50 bg-slate-800/50 backdrop-blur-sm py-3.5 pl-12 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all outline-none"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2 group">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-300 group-focus-within:text-primary-400 transition-colors">
                  Password
                </label>
                <a href="#" className="text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-primary-400 transition-colors" />
                </div>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full rounded-xl border border-slate-700/50 bg-slate-800/50 backdrop-blur-sm py-3.5 pl-12 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all outline-none"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:from-primary-500 hover:to-blue-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-900 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  Sign In to Dashboard
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-800/60">
            <p className="text-center text-sm text-slate-400">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-white hover:text-primary-400 transition-colors">
                Create one now
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
