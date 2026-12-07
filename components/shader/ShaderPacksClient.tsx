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

import { useCallback, useEffect, useState } from 'react';
import { Sparkles, UploadCloud, Download, Trash2, Loader2, FileArchive, Globe } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { useAuth } from '@/components/AuthProvider';

interface ShaderPack {
  id: string;
  owner_id: string | null;
  title: string;
  description: string | null;
  tags: string[] | null;
  downloads: number;
  likes: number;
  file_path: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

export default function ShaderPacksClient() {
  const { user, configured } = useAuth();
  const [packs, setPacks] = useState<ShaderPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadPacks = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setPacks([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('assets')
      .select('*')
      .eq('type', 'shader')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .limit(60);
    setPacks((data as ShaderPack[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (configured) loadPacks();
    else setLoading(false);
  }, [configured, loadPacks]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const supabase = getSupabaseBrowser();
    if (!supabase || !user) {
      setMessage('Please sign in to upload a shader pack.');
      return;
    }
    if (!file) {
      setMessage('Choose a .zip file to upload.');
      return;
    }
    if (!title.trim()) {
      setMessage('Please enter a title.');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setMessage('Shader packs must be uploaded as a .zip file.');
      return;
    }

    setUploading(true);
    try {
      const path = `shaders/${crypto.randomUUID()}.zip`;
      const { error: upErr } = await supabase.storage
        .from('assets')
        .upload(path, file, { contentType: 'application/zip', upsert: false });
      if (upErr) throw upErr;

      const { data: urlData } = supabase.storage.from('assets').getPublicUrl(path);
      const { error: insErr } = await supabase.from('assets').insert({
        type: 'shader',
        title: title.trim(),
        description: description.trim() || null,
        tags: [],
        file_path: urlData.publicUrl,
        owner_id: user.id,
      });
      if (insErr) throw insErr;

      setTitle('');
      setDescription('');
      setFile(null);
      setMessage('Shader pack published!');
      await loadPacks();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(pack: ShaderPack) {
    const supabase = getSupabaseBrowser();
    if (!supabase || !user || pack.owner_id !== user.id) return;
    if (!confirm(`Delete "${pack.title}"?`)) return;
    await supabase.from('assets').delete().eq('id', pack.id);
    if (pack.file_path) {
      const match = pack.file_path.match(/shaders\/[^?]+/);
      if (match) await supabase.storage.from('assets').remove([match[0]]);
    }
    await loadPacks();
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
              <Sparkles size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Shader Packs</h1>
              <p className="text-sm text-text-muted">
                Upload and share Bloxd.io shader packs as .zip files with the PlanetBloxd community.
              </p>
            </div>
          </div>
        </header>

        {configured && user && (
          <form
            onSubmit={handleUpload}
            className="mb-10 rounded-2xl border border-surface-border bg-surface p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-white">Publish a shader pack</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Pack title (e.g. Aurora Bloom Shaders)"
                className="px-3 py-2 text-sm rounded-lg bg-background border border-surface-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <label className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-background border border-surface-border text-text-muted cursor-pointer hover:border-primary/60">
                <FileArchive size={16} />
                <span className="truncate">{file ? file.name : 'Choose .zip file'}</span>
                <input
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description of what your shader pack changes (optional)"
              rows={3}
              className="w-full px-3 py-2 text-sm rounded-lg bg-background border border-surface-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary-hover disabled:opacity-60 transition-colors"
              >
                {uploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
                {uploading ? 'Uploading…' : 'Publish pack'}
              </button>
              {message && <span className="text-xs text-text-muted">{message}</span>}
            </div>
          </form>
        )}

        {!configured && (
          <div className="mb-10 rounded-2xl border border-surface-border bg-surface p-5 text-sm text-text-muted">
            Community features are offline. Set the Supabase environment variables to enable shader pack uploads and browsing.
          </div>
        )}
        {configured && !user && (
          <div className="mb-10 rounded-2xl border border-surface-border bg-surface p-5 text-sm text-text-muted">
            Sign in (using the button in the sidebar) to publish your own shader packs.
          </div>
        )}

        <section>
          {loading ? (
            <div className="flex items-center gap-2 text-text-muted text-sm">
              <Loader2 size={16} className="animate-spin" /> Loading shader packs…
            </div>
          ) : packs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-surface-border p-10 text-center text-text-subtle">
              <Globe size={28} className="mx-auto mb-3 text-text-subtle" />
              No shader packs yet. Be the first to upload one!
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {packs.map((pack) => (
                <article
                  key={pack.id}
                  className="rounded-2xl border border-surface-border bg-surface p-4 flex flex-col"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center text-primary shrink-0">
                      <FileArchive size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-white truncate" title={pack.title}>
                        {pack.title}
                      </h3>
                      <p className="text-xs text-text-subtle">
                        {pack.downloads} downloads · {pack.likes} likes
                      </p>
                    </div>
                  </div>
                  {pack.description && (
                    <p className="mt-3 text-sm text-text-muted line-clamp-3">{pack.description}</p>
                  )}
                  <div className="mt-4 pt-3 border-t border-surface-border flex items-center justify-between">
                    {pack.file_path ? (
                      <a
                        href={pack.file_path}
                        download
                        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                      >
                        <Download size={15} /> Download
                      </a>
                    ) : (
                      <span className="text-xs text-text-subtle">No file</span>
                    )}
                    {user && pack.owner_id === user.id && (
                      <button
                        onClick={() => handleDelete(pack)}
                        className="p-1.5 text-text-subtle hover:text-red-400 rounded-lg hover:bg-surface-hover transition-colors"
                        title="Delete"
                        aria-label="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
