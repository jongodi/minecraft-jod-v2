import { describe, expect, it } from 'vitest';
import { randomBytes, scryptSync } from 'crypto';
import { hashPassword, needsRehash, verifyPassword, passwordProblem, createInvite, consumeInvite, peekInvite, closeInvite, listInvites, INVITE_USES } from '@/lib/crew-access';

describe('passwords', () => {
  it('verifies the password it hashed and nothing else', async () => {
    const hash = await hashPassword('kastali-42');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('kastali-42', hash)).toBe(true);
    expect(await verifyPassword('kastali-43', hash)).toBe(false);
    expect(await verifyPassword('kastali-42', null)).toBe(false);
    expect(await verifyPassword('kastali-42', 'garbage')).toBe(false);
  });

  it('salts, so the same password never hashes the same twice', async () => {
    expect(await hashPassword('sama')).not.toBe(await hashPassword('sama'));
  });

  it('writes the OWASP cost into the hash, and does not ask to rehash it', async () => {
    const hash = await hashPassword('kastali-42');
    expect(hash).toMatch(/^scrypt\$ln=17,r=8,p=1\$[\w-]{22}\$[\w-]{86}$/);
    expect(needsRehash(hash)).toBe(false);
  });

  it('still verifies a hash from before the cost was raised, and asks to rehash it', async () => {
    /* the old format exactly as the old hashPassword wrote it: Node's default N = 2^14 */
    const salt = randomBytes(16);
    const old = `scrypt$${salt.toString('base64url')}$${scryptSync('gamla-orðið'.normalize('NFKC'), salt, 64).toString('base64url')}`;
    expect(await verifyPassword('gamla-orðið', old)).toBe(true);
    expect(await verifyPassword('gamla-ordid', old)).toBe(false);
    expect(needsRehash(old)).toBe(true);
  });

  it('refuses a stored cost it does not know or that is out of bounds', async () => {
    const [, , salt, hash] = (await hashPassword('kastali-42')).split('$');
    for (const cost of ['ln=30,r=8,p=1', 'ln=17,r=99,p=1', 'ln=13,r=8,p=1', 'N=131072,r=8,p=1', '']) {
      expect(await verifyPassword('kastali-42', `scrypt$${cost}$${salt}$${hash}`)).toBe(false);
      expect(needsRehash(`scrypt$${cost}$${salt}$${hash}`)).toBe(false);
    }
  });

  it('turns away passwords that are too short, too long or not text', () => {
    expect(passwordProblem('abc')).toMatch(/minnst/);
    expect(passwordProblem('x'.repeat(200))).toMatch(/mest/);
    expect(passwordProblem(42)).toMatch(/texti/);
    expect(passwordProblem('nógu langt')).toBeNull();
  });
});

describe('sign-in links', () => {
  it('carries several devices, then closes', async () => {
    const inv = await createInvite('joenana', 2);
    expect(inv.maxUses).toBe(2);
    expect(await consumeInvite(inv.key)).toBe('joenana');
    expect(await consumeInvite(inv.key)).toBe('joenana');
    expect(await consumeInvite(inv.key)).toBeNull();
    expect(await consumeInvite('not-a-real-key-at-all-xx')).toBeNull();
  });

  it('can be looked at without being spent, as a link that is opened is', async () => {
    const inv = await createInvite('joenana', 1);
    expect(await peekInvite(inv.key)).toBe('joenana');
    expect(await peekInvite(inv.key)).toBe('joenana');
    expect(await consumeInvite(inv.key)).toBe('joenana');
    expect(await peekInvite(inv.key)).toBeNull();
    expect(await peekInvite('not-a-real-key-at-all-xx')).toBeNull();
  });

  it('can be shut early and then drops off the list', async () => {
    const inv = await createInvite('AmmaGaur');
    expect(inv.maxUses).toBe(INVITE_USES);
    expect((await listInvites('ammagaur')).some(i => i.key === inv.key)).toBe(true);
    expect(await closeInvite(inv.key)).toBe(true);
    expect(await consumeInvite(inv.key)).toBeNull();
    expect((await listInvites('AmmaGaur')).some(i => i.key === inv.key)).toBe(false);
  });
});
