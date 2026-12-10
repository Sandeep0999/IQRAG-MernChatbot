import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useAuth } from '../contexts/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const initialEmail = location.state?.registeredEmail || '';
  const successBanner = location.state?.successMessage || '';
  const redirectPath = location.state?.from?.pathname || '/chat';

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password, rememberMe });
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setServerError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="px-4 sm:px-6 h-16 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link to="/" className="rounded-md">
          <BrandLogo />
        </Link>
        <ThemeSwitcher variant="compact" />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="w-full max-w-[400px]"
        >
          <div className="rounded-xl border border-border bg-bg-elevated p-6 sm:p-8 shadow-subtle">
            <div className="mb-6">
              <h1 className="text-[24px] font-semibold tracking-tight text-text">
                Welcome back
              </h1>
              <p className="mt-1.5 text-[14px] text-text-secondary">
                Sign in to access your documents and conversations.
              </p>
            </div>

            {successBanner && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 p-3 rounded-md border border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)] text-[13px]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successBanner}</span>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-md border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)] text-[13px]"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="student@example.com"
                value={email}
                error={fieldErrors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                error={fieldErrors.password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password)
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="p-1 rounded-sm text-text-secondary hover:text-text transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-[var(--color-accent)] cursor-pointer"
                  />
                  <span className="text-[13px] text-text-secondary">Remember me</span>
                </label>
              </div>

              <Button
                type="submit"
                size="lg"
                isLoading={isSubmitting}
                className="w-full mt-2"
              >
                Sign in
              </Button>
            </form>

            <p className="mt-6 text-center text-[13.5px] text-text-secondary">
              Don&apos;t have an account?{' '}
              <Link
                to="/signup"
                className="font-medium text-accent hover:underline underline-offset-2"
              >
                Create one
              </Link>
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
