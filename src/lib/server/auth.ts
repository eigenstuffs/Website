import { env } from '$env/dynamic/private';
import { createHash, timingSafeEqual } from 'crypto';

export function getEnv(key: string): string {
	return env[key] || (typeof process !== 'undefined' ? process.env[key] : '') || '';
}

export function getPassword(): string {
	return getEnv('NOTES_PASSWORD').trim();
}

export function getSessionToken(): string {
	return createHash('sha256')
		.update(`notes-session:${getPassword()}`)
		.digest('hex');
}

const digest = (value: string) => createHash('sha256').update(value).digest();

export function passwordMatches(attempt: unknown): boolean {
	const password = getPassword();
	return (
		!!password && typeof attempt === 'string' && timingSafeEqual(digest(attempt), digest(password))
	);
}

/** Always false when no password is set, so a missing env var never opens the private pages. */
export function isAuthenticated(cookies: { get: (name: string) => string | undefined }): boolean {
	return !!getPassword() && cookies.get('notes_session') === getSessionToken();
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
