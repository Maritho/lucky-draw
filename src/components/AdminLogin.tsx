import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppProvider';
import { Trophy, KeyRound, Mail, AlertCircle, Database } from 'lucide-react';
import { motion } from 'motion/react';

export function AdminLogin() {
  const { login, isAdminAuthed, isFirebaseActive } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  if (isAdminAuthed) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const success = isFirebaseActive
        ? await login(email, password)
        : await login(password || email);

      if (success) {
        navigate('/admin');
      } else {
        setErrorMsg(
          isFirebaseActive
            ? 'Firebase Authentication failed. Check email & password.'
            : 'Incorrect admin password.'
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Login error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden"
      >
        <div className="bg-gradient-to-br from-indigo-500 to-violet-600 p-8 text-white flex flex-col items-center">
          <div className="bg-white/20 p-4 rounded-full mb-4">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-1">Lucky Draw Admin</h1>
          <p className="text-indigo-100 text-sm">
            {isFirebaseActive ? 'Sign in with Firebase Auth' : 'Enter password to access dashboard'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {/* Status Badge */}
          <div className="flex items-center justify-between text-xs px-3 py-2 bg-neutral-50 rounded-lg border border-neutral-200">
            <div className="flex items-center gap-1.5 text-neutral-600 font-medium">
              <Database className="w-3.5 h-3.5 text-indigo-500" />
              <span>Backend Mode:</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold ${isFirebaseActive
                ? 'bg-green-100 text-green-700'
                : 'bg-amber-100 text-amber-700'
                }`}
            >
              {isFirebaseActive ? 'Firebase Active' : 'LocalStorage (Demo)'}
            </span>
          </div>

          {isFirebaseActive && (
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-neutral-400" />
                </div>
                <input
                  type="email"
                  required={isFirebaseActive}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-shadow text-neutral-900"
                  placeholder="admin@luckydraw.com"
                  autoFocus
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <KeyRound className="h-5 w-5 text-neutral-400" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-shadow text-neutral-900"
                placeholder={isFirebaseActive ? '••••••••' : 'Hint: admin123'}
                autoFocus={!isFirebaseActive}
              />
            </div>
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </motion.div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-indigo-600 text-white font-medium py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-200 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? 'Signing in...' : 'Login'}
          </button>

          {!isFirebaseActive && (
            <p className="text-xs text-center text-neutral-400 mt-4">
              To activate Firebase Firestore & Auth, add credentials to <code className="bg-neutral-100 px-1 py-0.5 rounded text-neutral-600">.env</code>.
            </p>
          )}
        </form>
      </motion.div>
    </div>
  );
}
