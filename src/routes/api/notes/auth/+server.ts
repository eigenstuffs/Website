import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { dev } from '$app/environment';
import { getPassword, getSessionToken, isAuthenticated, passwordMatches } from '$lib/server/auth';

export const config = {
	runtime: 'nodejs24.x'
};

export const GET: RequestHandler = async ({ cookies }) => {
	if (isAuthenticated(cookies)) {
		return json({ authenticated: true });
	}
	return json({ authenticated: false }, { status: 401 });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	const { password } = await request.json();
	const storedPassword = getPassword();

	if (!storedPassword) {
		return json({
			error: 'NOTES_PASSWORD env var is not set'
		}, { status: 500 });
	}

	if (!passwordMatches(password)) {
		return json({ error: 'Invalid password' }, { status: 401 });
	}

	cookies.set('notes_session', getSessionToken(), {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		// Longer than a week, so the Sunday to-do visit does not need a new login.
		maxAge: 60 * 60 * 24 * 90
	});

	return json({ success: true });
};

export const DELETE: RequestHandler = async ({ cookies }) => {
	cookies.delete('notes_session', { path: '/' });
	return json({ success: true });
};
