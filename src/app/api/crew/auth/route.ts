import { NextRequest, NextResponse } from 'next/server';
import { badJson, jsonObject } from '@/lib/http';
import { cookies } from 'next/headers';
import { getCrewToken, createCrewSession, deleteCrewSession, CREW_COOKIE, SESSION_TTL, isCrewUsername, canonicalUsername } from '@/lib/crew';
import { checkRateLimit, clearRateLimit, clientKey } from '@/lib/rateLimit';
import { getPasswordHash, hashPassword, needsRehash, setPasswordHash, verifyPassword } from '@/lib/crew-access';
import { timingSafeEqual } from 'crypto';

/* longer than any password (PASSWORD_MAX is 128) or token the site hands out */
const TOKEN_MAX = 256;
/* tries at one account an hour, from everywhere together */
const ACCOUNT_TRIES = 20;

export async function POST(req: NextRequest) {
  const body = await jsonObject(req);
  if (!body) return badJson();
  const { username, token } = body;
  if (typeof username !== 'string' || typeof token !== 'string' || !username || !token) {
    return NextResponse.json({ error: 'Notandanafn eða lykilorð vantar.' }, { status: 400 });
  }
  /* nothing that long is a password or a token, and scrypt was run on whatever came */
  if (token.length > TOKEN_MAX) return NextResponse.json({ error: 'Lykilorðið er ekki rétt.' }, { status: 401 });

  /* Tries are counted per address and per account tried, and a sign-in
     forgets only its own account's count: counted per address alone, one
     member's own sign-in wiped the count of guesses at another's password,
     and four guesses and a sign-in could go round for ever. */
  const ip = clientKey(req.headers);
  const known = isCrewUsername(username);
  const action = `crew-auth:${known ? canonicalUsername(username).toLowerCase() : '?'}`;
  const { limited } = await checkRateLimit(ip, action);
  /* and per account whatever the address: a guesser with addresses to spare
     got five tries from each. A try the address is already refused for is not
     counted against the account: counted, one address could keep asking past
     its own limit until the member's own right password was turned away too,
     hour after hour. */
  const account = known && !limited ? await checkRateLimit(canonicalUsername(username).toLowerCase(), 'crew-auth-account', ACCOUNT_TRIES, 60 * 60) : { limited: false };
  if (limited || account.limited) {
    return NextResponse.json({ error: 'Of margar tilraunir. Reyndu aftur síðar.' }, { status: 429 });
  }

  /* the member's own password first, then the token from the environment as the fallback */
  const stored = known ? await getPasswordHash(username) : null;
  const byPassword = known && await verifyPassword(token, stored);
  const expected = known ? getCrewToken(username) : undefined;
  /* compared as bytes: a token with as many characters but more bytes (ð, þ)
     would otherwise make timingSafeEqual throw instead of simply not match */
  const given = Buffer.from(token), wanted = expected ? Buffer.from(expected) : null;
  const byToken = !!wanted && given.length === wanted.length && timingSafeEqual(given, wanted);
  if (!byPassword && !byToken) {
    return NextResponse.json({ error: 'Lykilorðið er ekki rétt.' }, { status: 401 });
  }

  await clearRateLimit(ip, action);
  const name = canonicalUsername(username);
  /* the account's own count too: left standing, twenty failed tries from
     anywhere (a guesser's, or a member's own old phone) kept the member out
     for an hour after they had signed in */
  await clearRateLimit(name.toLowerCase(), 'crew-auth-account');
  /* a hash from before the cost was raised is rewritten at today's cost now,
     while the password is at hand; a failure here never blocks the sign-in */
  if (byPassword && needsRehash(stored)) {
    try { await setPasswordHash(name, await hashPassword(token)); } catch { /* the next sign-in tries again */ }
  }
  const sessionId = await createCrewSession(name);
  const res = NextResponse.json({ ok: true, username: name });
  /* a year: signing in is a one-time thing, and the link the admin hands out
     sets the same cookie with the same life */
  res.cookies.set(CREW_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    path:     '/',
    maxAge:   SESSION_TTL,
    secure:   process.env.NODE_ENV === 'production',
  });
  return res;
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(CREW_COOKIE)?.value;
    if (sessionId) await deleteCrewSession(sessionId);
  } catch { /* non-fatal */ }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CREW_COOKIE, '', { maxAge: 0, path: '/' });
  return res;
}
