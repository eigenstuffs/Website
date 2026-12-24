import { env } from '$env/dynamic/private';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';

export function getEnv(key: string): string {
	return env[key] || (typeof process !== 'undefined' ? process.env[key] : '') || '';
}

export function getPassword(): string {
	return getEnv('NOTES_PASSWORD').trim();
}

const digest = (value: string) => createHash('sha256').update(value).digest();

export function passwordMatches(attempt: unknown): boolean {
	const password = getPassword();
	return (
		!!password && typeof attempt === 'string' && timingSafeEqual(digest(attempt), digest(password))
	);
}

/**
 * Signs with a key made from the GitHub token, which is long and random. The
 * password is not used here: guessing it must not be enough to forge a session.
 */
function sign(value: string): string {
	const secret = getEnv('GITHUB_TOKEN');
	if (!secret) throw new Error('GITHUB_TOKEN is not set');
	return createHmac('sha256', `private-pages:${secret}`).update(value).digest('base64url');
}

/** Stores a signed value in a cookie that scripts cannot read and that expires. */
function setSigned(cookies: Cookies, name: string, value: string, seconds: number) {
	const payload = `${value}.${Date.now() + seconds * 1000}`;
	cookies.set(name, `${payload}.${sign(`${name}:${payload}`)}`, {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		maxAge: seconds
	});
}

/** The value of a signed cookie, or null if it is missing, altered or expired. */
function getSigned(cookies: Pick<Cookies, 'get'>, name: string): string | null {
	const [value, expires, signature, ...rest] = (cookies.get(name) ?? '').split('.');
	if (!value || !expires || !signature || rest.length || !getEnv('GITHUB_TOKEN')) return null;
	const expected = sign(`${name}:${value}.${expires}`);
	if (!timingSafeEqual(digest(signature), digest(expected))) return null;
	return Number(expires) > Date.now() ? value : null;
}

const SESSION = 'notes_session';
const DAY = 60 * 60 * 24;

export type SignInMethod = 'passkey' | 'password';

/** A password session is short: it is only meant for setting up a passkey. */
export function startSession(cookies: Cookies, method: SignInMethod) {
	setSigned(cookies, SESSION, method, method === 'passkey' ? 30 * DAY : DAY);
}

export function endSession(cookies: Cookies) {
	cookies.delete(SESSION, { path: '/' });
}

export function sessionMethod(cookies: Pick<Cookies, 'get'>): SignInMethod | null {
	const method = getSigned(cookies, SESSION);
	return method === 'passkey' || method === 'password' ? method : null;
}

export function isAuthenticated(cookies: Pick<Cookies, 'get'>): boolean {
	return sessionMethod(cookies) !== null;
}

/** Remembers a passkey challenge for five minutes. `use` keeps adding and signing in apart. */
export function setChallenge(cookies: Cookies, use: 'add' | 'login', challenge: string) {
	setSigned(cookies, `passkey_${use}`, challenge, 300);
}

/** Reads the challenge and clears it, so each is used once. */
export function takeChallenge(cookies: Cookies, use: 'add' | 'login'): string | null {
	const challenge = getSigned(cookies, `passkey_${use}`);
	cookies.delete(`passkey_${use}`, { path: '/' });
	return challenge;
}

export async function gistFetch(gistId: string, method: string = 'GET', body?: Record<string, unknown>) {
	return await fetch(`https://api.github.com/gists/${gistId}`, {
		method,
		headers: {
			Authorization: `token ${getEnv('GITHUB_TOKEN')}`,
			Accept: 'application/vnd.github.v3+json',
			...(body ? { 'Content-Type': 'application/json' } : {})
		},
		...(body ? { body: JSON.stringify(body) } : {})
	});
}
