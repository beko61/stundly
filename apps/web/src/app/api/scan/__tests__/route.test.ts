import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from '../route';
import { NextRequest } from 'next/server';

// ── Mocks ──────────────────────────────────────────────────────────────────

const mockGetUser = vi.fn();

vi.mock('next/headers', () => ({
  cookies: vi.fn().mockImplementation(() => ({
    getAll: () => [],
    set: vi.fn(),
  })),
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn().mockImplementation(() => ({
    auth: { getUser: mockGetUser },
  })),
}));

// Rate limit helper — testte her zaman allowed dön
vi.mock('@/lib/rateLimit/check', () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ allowed: true, count: 1, limit: 20, retryAfterSec: 0 }),
}));

const mockTake = vi.fn();
const mockRefund = vi.fn();
vi.mock('@/lib/scan/monthLimit', () => ({ takeMonthlyScan: (...a: unknown[]) => mockTake(...a) }));

const mockAnthropicCreate = vi.fn();
vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: { create: mockAnthropicCreate },
  })),
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeRequest(body: unknown) {
  return new NextRequest('http://localhost/api/scan', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

const VALID_BODY = {
  image: 'data:image/jpeg;base64,/9j/abc123',
  mediaType: 'image/jpeg',
  consentAt: '2026-12-01T10:00:00.000Z',
};

const ANTHROPIC_SUCCESS = {
  content: [{ type: 'text', text: '{"eintraege":[],"hinweis":"Keine Arbeitszeiten erkannt"}' }],
};

// ── Tests ──────────────────────────────────────────────────────────────────

describe('POST /api/scan', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      ANTHROPIC_API_KEY: 'test-key',
      NEXT_PUBLIC_SUPABASE_URL: 'http://localhost',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
    };
    // Default: authenticated user
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } } });
    mockAnthropicCreate.mockResolvedValue(ANTHROPIC_SUCCESS);
    vi.clearAllMocks();
    mockTake.mockResolvedValue({ allowed: true, error: '', refund: mockRefund });
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  // ── Auth ──

  it('401 — kimlik doğrulama olmadan erişim reddedilmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(401);
    const json = await res.json() as { error: string };
    expect(json.error).toContain('authentifiziert');
  });

  // ── Environment ──

  it('500 — ANTHROPIC_API_KEY eksik olunca hata dönmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } } });
    delete process.env.ANTHROPIC_API_KEY;
    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(500);
    const json = await res.json() as { error: string };
    expect(json.error).toBe('ANTHROPIC_API_KEY nicht konfiguriert.');
  });

  // ── Input validation ──

  it('400 — geçersiz JSON body gönderilince hata dönmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } } });
    const req = new NextRequest('http://localhost/api/scan', {
      method: 'POST',
      body: 'bu-gecersiz-json',
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('400 — desteklenmeyen medya tipi reddedilmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } } });
    const res = await POST(makeRequest({ image: 'data:image/bmp;base64,abc', mediaType: 'image/bmp' }));
    expect(res.status).toBe(400);
    const json = await res.json() as { error: string };
    expect(json.error).toContain('Bildtyp');
  });

  it('413 — 4 MB üzerindeki resim reddedilmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } } });
    const bigImage = 'A'.repeat(4 * 1024 * 1024 + 1);
    const res = await POST(makeRequest({ image: bigImage, mediaType: 'image/jpeg' }));
    expect(res.status).toBe(413);
    const json = await res.json() as { error: string };
    expect(json.error).toContain('3 MB');
  });

  // ── Rate limiting ──

  it('429 — rateLimit helper allowed=false dönerse 429 döner', async () => {
    const userId = `rate-limit-test-${Date.now()}`;
    mockGetUser.mockResolvedValue({ data: { user: { id: userId } } });
    // Mock'u geçici olarak bu test için "blocked" yap
    const { checkRateLimit } = await import('@/lib/rateLimit/check');
    (checkRateLimit as unknown as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ allowed: false, count: 20, limit: 20, retryAfterSec: 3600 });

    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(429);
    const json = await res.json() as { error: string };
    expect(json.error).toMatch(/Scan|Anfragen|Limit/);
    expect(res.headers.get('Retry-After')).toBe('3600');
  });

  it('Monatslimit: aufgebraucht → 429 ohne KI-Aufruf; ungültiges Bild zählt nicht', async () => {
    mockTake.mockResolvedValue({ allowed: false, error: 'Die 2 Foto-Scans', refund: mockRefund });
    expect((await POST(makeRequest({ image: 'x', mediaType: 'image/bmp' }))).status).toBe(400);
    expect(mockTake).not.toHaveBeenCalled();
    expect((await POST(makeRequest(VALID_BODY))).status).toBe(429);
    expect(mockTake).toHaveBeenCalledWith('person', 'user-123');
    expect(mockAnthropicCreate).not.toHaveBeenCalled();
  });

  it('Scan ohne Ergebnis oder mit KI-Fehler wird zurückgegeben, erfolgreicher nicht', async () => {
    mockAnthropicCreate.mockResolvedValue(ANTHROPIC_SUCCESS); // leere Liste
    await POST(makeRequest(VALID_BODY));
    expect(mockRefund).toHaveBeenCalledTimes(1);
    mockAnthropicCreate.mockRejectedValue(new Error('x'));
    await POST(makeRequest(VALID_BODY));
    expect(mockRefund).toHaveBeenCalledTimes(2);
    mockAnthropicCreate.mockResolvedValue({ content: [{ type: 'text', text: '{"eintraege":[{"datum":"2026-04-01"}]}' }] });
    await POST(makeRequest(VALID_BODY));
    expect(mockRefund).toHaveBeenCalledTimes(2);
  });

  // ── Anthropic API ──

  it('502 — Anthropic API hatası kullanıcıya anlamlı mesajla dönmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: `anthropic-err-${Date.now()}` } } });
    mockAnthropicCreate.mockRejectedValue(new Error('Connection timeout'));
    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(502);
    const json = await res.json() as { error: string };
    expect(json.error).toContain('KI-Fehler');
  });

  // ── Başarılı akış ──

  it('200 — geçerli resim ile doğru JSON ayrıştırması yapılmalı', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: `success-${Date.now()}` } } });
    mockAnthropicCreate.mockResolvedValue({
      content: [{
        type: 'text',
        text: '{"eintraege":[{"datum":"2026-04-01","beginn":"08:00","ende":"17:00","pause_minuten":60}],"hinweis":"1 Eintrag erkannt"}',
      }],
    });
    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(200);
    const json = await res.json() as { parsed: { eintraege: unknown[] } };
    expect(json.parsed).not.toBeNull();
    expect(json.parsed.eintraege).toHaveLength(1);
  });

  it('200 — JSON olmayan Anthropic yanıtında parsed null dönmeli', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: `nojson-${Date.now()}` } } });
    mockAnthropicCreate.mockResolvedValue({
      content: [{ type: 'text', text: 'Kein Bild erkennbar.' }],
    });
    const res = await POST(makeRequest(VALID_BODY));
    expect(res.status).toBe(200);
    const json = await res.json() as { parsed: unknown };
    expect(json.parsed).toBeNull();
  });

  it('doğru model kullanılıyor (claude-haiku-5-5)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: `model-${Date.now()}` } } });
    mockAnthropicCreate.mockResolvedValue(ANTHROPIC_SUCCESS);
    await POST(makeRequest(VALID_BODY));
    expect(mockAnthropicCreate).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'claude-haiku-5-5' })
    );
  });

  it('ganzer Monat: genug Tokens (vorher 1024 → JSON brach ab) + heutiges Datum im Prompt', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: `month-${Date.now()}` } } });
    mockAnthropicCreate.mockResolvedValue(ANTHROPIC_SUCCESS);
    await POST(makeRequest(VALID_BODY));
    const arg = mockAnthropicCreate.mock.calls.at(-1)![0] as {
      max_tokens: number; messages: { content: { type: string; text?: string }[] }[];
    };
    expect(arg.max_tokens).toBeGreaterThanOrEqual(4096);
    const prompt = arg.messages[0]!.content.find(c => c.type === 'text')!.text!;
    expect(prompt).toContain(`Heute ist ${new Date().toISOString().slice(0, 10)}`);
  });
});
