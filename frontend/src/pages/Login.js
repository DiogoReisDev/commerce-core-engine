import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        toast.success('Logged in successfully!');
      } else {
        await register(email, password, fullName);
        toast.success('Account created successfully!');
      }
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-black uppercase tracking-tighter text-white">
            {isLogin ? 'Welcome Back' : 'Join Us'}
          </h1>
          <p className="mt-2 text-neutral-400">{isLogin ? 'Log in to your account' : 'Create your account'}</p>
        </div>

        <div className="border border-white/10 bg-[#171717] p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div>
                <label htmlFor="fullName" className="mb-2 block text-sm font-medium uppercase tracking-wider text-white">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required={!isLogin}
                  className="h-12 w-full border border-white/10 bg-neutral-900 px-4 text-white placeholder:text-neutral-600 focus:border-[#BEF264] focus:outline-none focus:ring-1 focus:ring-[#BEF264]"
                  placeholder="John Doe"
                  data-testid="full-name-input"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium uppercase tracking-wider text-white">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 w-full border border-white/10 bg-neutral-900 px-4 text-white placeholder:text-neutral-600 focus:border-[#BEF264] focus:outline-none focus:ring-1 focus:ring-[#BEF264]"
                placeholder="you@example.com"
                data-testid="email-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium uppercase tracking-wider text-white">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-12 w-full border border-white/10 bg-neutral-900 px-4 text-white placeholder:text-neutral-600 focus:border-[#BEF264] focus:outline-none focus:ring-1 focus:ring-[#BEF264]"
                placeholder="••••••••"
                data-testid="password-input"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-none bg-[#BEF264] font-bold uppercase tracking-wider text-black hover:bg-[#A3D645] disabled:opacity-50"
              data-testid="submit-button"
            >
              {loading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-neutral-400 hover:text-[#BEF264]"
              data-testid="toggle-auth-mode"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
            </button>
          </div>
        </div>

        <div className="mt-4 text-center">
          <Link to="/" className="text-sm text-neutral-400 hover:text-[#BEF264]">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
