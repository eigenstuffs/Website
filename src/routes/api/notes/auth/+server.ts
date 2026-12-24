import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { endSession, getPassword, passwordMatches, startSession } from '$lib/server/auth';
import { readPasskeys } from '$lib/server/passkeys';

export const config = {
	runtime: 'nodejs24.x'
};

/** Password sign-in, which only works until the first passkey is added. */
export const POST: RequestHandler = async ({ request, cookies }) => {
	const { password } = await request.json();
	if (!getPassword()) error(500, 'NOTES_PASSWORD is not set');
	if ((await readPasskeys()).length) error(403, 'Sign in with your passkey');
	if (!passwordMatches(password)) error(401, 'That password is not right.');
	startSession(cookies, 'password');
	return json({ success: true });
};

export const DELETE: RequestHandler = async ({ cookies }) => {
	endSession(cookies);
	return json({ success: true });
};
