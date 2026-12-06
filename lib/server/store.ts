import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Challenge, ChallengeStatus, Profile } from '../game';
import { config } from './config';

export type ChallengeFilter = { status?: ChallengeStatus[]; wallet?: string; limit?: number };

export interface Store {
  getProfile(wallet: string): Promise<Profile | null>;
  getProfiles(wallets: string[]): Promise<Profile[]>;
  listProfiles(): Promise<Profile[]>;
  insertProfile(p: Profile): Promise<Profile>;
  updateProfile(wallet: string, patch: Partial<Profile>): Promise<Profile | null>;
  usernameTaken(username: string, exceptWallet: string): Promise<boolean>;

  insertChallenge(c: Challenge): Promise<Challenge>;
  getChallenge(id: string): Promise<Challenge | null>;
  listChallenges(f: ChallengeFilter): Promise<Challenge[]>;
  /** Applies `patch` only if every key in `expect` currently matches. Returns the updated row, or null. */
  updateChallenge(id: string, patch: Partial<Challenge>, expect?: Partial<Challenge>): Promise<Challenge | null>;

  /** Records a payment signature. Returns false if it was already used. */
  claimSignature(sig: string): Promise<boolean>;

  /** Demo-mode ledger. Throws 'INSUFFICIENT' if the balance would go below zero. */
  getBalance(wallet: string): Promise<number>;
  addBalance(wallet: string, delta: number): Promise<number>;
}

// ---------------------------------------------------------------- file store (local dev)

type FileData = {
  profiles: Record<string, Profile>;
  challenges: Record<string, Challenge>;
  sigs: Record<string, true>;
  balances: Record<string, number>;
};

class FileStore implements Store {
  private data: FileData | null = null;
  private file = process.env.VERCEL ? '/tmp/outgain-db.json' : path.join(process.cwd(), '.data', 'db.json');
  private chain: Promise<unknown> = Promise.resolve();

  private async load(): Promise<FileData> {
    if (this.data) return this.data;
    try {
      this.data = JSON.parse(await fs.readFile(this.file, 'utf8'));
    } catch {
      this.data = { profiles: {}, challenges: {}, sigs: {}, balances: {} };
    }
    return this.data!;
  }
  private async save() {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    await fs.writeFile(this.file, JSON.stringify(this.data, null, 1));
  }
  /** serialise mutations so check-and-set is atomic within this process */
  private lock<T>(fn: (d: FileData) => Promise<T> | T): Promise<T> {
    const run = this.chain.then(async () => {
      const d = await this.load();
      const out = await fn(d);
      await this.save();
      return out;
    });
    this.chain = run.catch(() => undefined);
    return run;
  }

  async getProfile(w: string) { return (await this.load()).profiles[w] ?? null; }
  async getProfiles(ws: string[]) { const d = await this.load(); return ws.map((w) => d.profiles[w]).filter(Boolean); }
  async listProfiles() { return Object.values((await this.load()).profiles); }
  insertProfile(p: Profile) { return this.lock((d) => (d.profiles[p.wallet] ??= p)); }
  updateProfile(w: string, patch: Partial<Profile>) {
    return this.lock((d) => (d.profiles[w] ? (d.profiles[w] = { ...d.profiles[w], ...patch }) : null));
  }
  async usernameTaken(u: string, except: string) {
    return Object.values((await this.load()).profiles).some((p) => p.username.toLowerCase() === u.toLowerCase() && p.wallet !== except);
  }

  insertChallenge(c: Challenge) { return this.lock((d) => (d.challenges[c.id] = c)); }
  async getChallenge(id: string) { return (await this.load()).challenges[id] ?? null; }
  async listChallenges(f: ChallengeFilter) {
    let rows = Object.values((await this.load()).challenges);
    if (f.status) rows = rows.filter((c) => f.status!.includes(c.status));
    if (f.wallet) rows = rows.filter((c) => c.creator === f.wallet || c.opponent === f.wallet);
    rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return rows.slice(0, f.limit ?? 200);
  }
  updateChallenge(id: string, patch: Partial<Challenge>, expect: Partial<Challenge> = {}) {
    return this.lock((d) => {
      const c = d.challenges[id];
      if (!c) return null;
      for (const [k, v] of Object.entries(expect)) if ((c as any)[k] !== v) return null;
      return (d.challenges[id] = { ...c, ...patch });
    });
  }

  claimSignature(sig: string) {
    return this.lock((d) => (d.sigs[sig] ? false : (d.sigs[sig] = true)));
  }

  async getBalance(w: string) { return (await this.load()).balances[w] ?? 0; }
  addBalance(w: string, delta: number) {
    return this.lock((d) => {
      const next = Math.round(((d.balances[w] ?? 0) + delta) * 100) / 100;
      if (next < 0) throw new Error('INSUFFICIENT');
      return (d.balances[w] = next);
    });
  }
}

// ---------------------------------------------------------------- Supabase store (production)

class SupabaseStore implements Store {
  constructor(private sb: SupabaseClient) {}

  private async one<T>(q: PromiseLike<any>): Promise<T | null> {
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data as T | null;
  }

  getProfile(w: string) { return this.one<Profile>(this.sb.from('profiles').select('*').eq('wallet', w).maybeSingle()); }
  async getProfiles(ws: string[]) {
    if (!ws.length) return [];
    return (await this.one<Profile[]>(this.sb.from('profiles').select('*').in('wallet', ws))) ?? [];
  }
  async listProfiles() { return (await this.one<Profile[]>(this.sb.from('profiles').select('*').limit(5000))) ?? []; }
  async insertProfile(p: Profile) {
    const { error } = await this.sb.from('profiles').insert(p);
    if (error && error.code !== '23505') throw new Error(error.message);
    return (await this.getProfile(p.wallet))!;
  }
  updateProfile(w: string, patch: Partial<Profile>) {
    return this.one<Profile>(this.sb.from('profiles').update(patch).eq('wallet', w).select().maybeSingle());
  }
  async usernameTaken(u: string, except: string) {
    const rows = await this.one<Profile[]>(this.sb.from('profiles').select('wallet').ilike('username', u).neq('wallet', except));
    return !!rows?.length;
  }

  async insertChallenge(c: Challenge) { return (await this.one<Challenge>(this.sb.from('challenges').insert(c).select().single()))!; }
  getChallenge(id: string) { return this.one<Challenge>(this.sb.from('challenges').select('*').eq('id', id).maybeSingle()); }
  async listChallenges(f: ChallengeFilter) {
    let q = this.sb.from('challenges').select('*').order('created_at', { ascending: false }).limit(f.limit ?? 200);
    if (f.status) q = q.in('status', f.status);
    if (f.wallet) q = q.or(`creator.eq.${f.wallet},opponent.eq.${f.wallet}`);
    return (await this.one<Challenge[]>(q)) ?? [];
  }
  updateChallenge(id: string, patch: Partial<Challenge>, expect: Partial<Challenge> = {}) {
    let q = this.sb.from('challenges').update(patch).eq('id', id);
    for (const [k, v] of Object.entries(expect)) q = v === null ? q.is(k, null) : q.eq(k, v as any);
    return this.one<Challenge>(q.select().maybeSingle());
  }

  async claimSignature(sig: string) {
    const { error } = await this.sb.from('payments').insert({ signature: sig });
    if (!error) return true;
    if (error.code === '23505') return false;
    throw new Error(error.message);
  }

  async getBalance(w: string) {
    const row = await this.one<{ balance: number }>(this.sb.from('balances').select('balance').eq('wallet', w).maybeSingle());
    return Number(row?.balance ?? 0);
  }
  async addBalance(w: string, delta: number) {
    const { data, error } = await this.sb.rpc('add_balance', { w, delta });
    if (error) throw new Error(error.message.includes('INSUFFICIENT') ? 'INSUFFICIENT' : error.message);
    return Number(data);
  }
}

const g = globalThis as unknown as { __outgainStore?: Store };

export function store(): Store {
  if (!g.__outgainStore) {
    g.__outgainStore =
      config.supabaseUrl && config.supabaseKey
        ? new SupabaseStore(createClient(config.supabaseUrl, config.supabaseKey, {
          auth: { persistSession: false },
          // Next.js caches fetch() on the server by default; game state must always be read fresh
          global: { fetch: (input: any, init?: any) => fetch(input, { ...init, cache: 'no-store' }) },
        }))
        : new FileStore();
  }
  return g.__outgainStore;
}
