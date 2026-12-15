import { describe, expect, it, beforeAll } from '@jest/globals';
import {
  createSessionToken,
  hashPassword,
  parseCookies,
  verifyPassword,
  verifySessionToken,
} from '../src/auth.js';

describe('auth unit tests (Jest)', () => {
  beforeAll(() => {
    process.env.DOSEFACIL_JWT_SECRET = 'chave-secreta-de-teste-com-mais-de-32-bytes';
  });

  it('hashes and verifies passwords with scrypt', async () => {
    const hash = await hashPassword('SenhaSegura123');

    expect(hash).toMatch(/^dosefacil\$scrypt\$/);
    await expect(verifyPassword('SenhaSegura123', hash)).resolves.toBe(true);
    await expect(verifyPassword('SenhaErrada123', hash)).resolves.toBe(false);
  });

  it('creates and verifies JWT session tokens', async () => {
    const token = await createSessionToken('user-123');
    const subject = await verifySessionToken(token);

    expect(subject).toBe('user-123');
    await expect(verifySessionToken('token-invalido')).resolves.toBeNull();
  });

  it('parses session cookies from request headers', () => {
    const cookies = parseCookies({
      headers: { cookie: 'foo=bar; dosefacil_session=abc%20123' },
    });

    expect(cookies).toEqual({
      foo: 'bar',
      dosefacil_session: 'abc 123',
    });
  });
});
