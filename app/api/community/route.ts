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

import { NextResponse } from 'next/server';
import { getSupabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// GET /api/community?type=pack  -> list public community assets from Supabase.
export async function GET(req: Request) {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ assets: [], configured: false });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');

  let query = supabase
    .from('assets')
    .select(
      'id, type, title, description, slug, tags, downloads, likes, thumbnail_url, created_at, owner_id'
    )
    .eq('visibility', 'public')
    .order('created_at', { ascending: false })
    .limit(60);

  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ assets: [], configured: true, error: error.message });
  }
  return NextResponse.json({ assets: data ?? [], configured: true });
}

// POST /api/community  -> create an asset (requires a signed-in user).
export async function POST(req: Request) {
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { type, title, description, tags } = body as {
    type?: string;
    title?: string;
    description?: string;
    tags?: string[];
  };

  if (!type || !['pack', 'script', 'model', 'world', 'shader'].includes(type) || !title) {
    return NextResponse.json(
      { error: 'Valid "type" (pack|script|model|world) and "title" are required.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('assets')
    .insert({
      owner_id: user.id,
      type,
      title,
      description: description ?? null,
      tags: tags ?? [],
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ asset: data }, { status: 201 });
}
