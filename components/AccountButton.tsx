'use client';

/**
 *  Copyright (c) 2026 khrotu. Apache License 2.0.
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import { useState } from 'react';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

export default function AccountButton() {
  const { user, loading, configured, signInWithEmail, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!configured) return null;

  if (loading) {
    return (
      <div className="px-3 py-2 text-xs text-text-subtle animate-pulse">
        Connecting…
      </div>
    );
  }

  if (user) {
    return (
      <div className="px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <UserIcon size={16} className="text-primary shrink-0" />
          <span className="text-sm text-text-muted truncate" title={user.email ?? ''}>
            {user.email}
          </span>
        </div>
        <button
          onClick={signOut}
          className="p-1.5 text-text-subtle hover:text-white rounded-lg hover:bg-surface transition-colors"
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="px-3 py-2">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg text-primary hover:bg-primary/10 w-full transition-colors"
        >
          <LogIn size={16} /> Sign in
        </button>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setMsg(null);
            const { error } = await signInWithEmail(email);
            setMsg(error ?? 'Check your email for a magic link.');
          }}
          className="space-y-2"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="w-full px-3 py-2 text-sm rounded-lg bg-surface border border-surface-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 text-sm font-medium rounded-lg bg-primary text-white hover:bg-primary-hover transition-colors"
            >
              Send link
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-2 text-sm rounded-lg border border-surface-border text-text-muted hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
          {msg && <p className="text-xs text-text-subtle">{msg}</p>}
        </form>
      )}
    </div>
  );
}
