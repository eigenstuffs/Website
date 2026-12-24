import { error, json } from '@sveltejs/kit';
import {
	generateAuthenticationOptions,
	verifyAuthenticationResponse
} from '@simplewebauthn/server';
import type { RequestHandler } from './$types';
import { setChallenge, startSession, takeChallenge } from '$lib/server/auth';
import { origins, readPasskeys, rpID } from '$lib/server/passkeys';

export const config = {
	runtime: 'nodejs24.x'
};

export const GET: RequestHandler = async ({ cookies }) => {
	// No list of passkeys is sent; the device offers the ones it holds for this site.
	const options = await generateAuthenticationOptions({ rpID, userVerification: 'required' });
	setChallenge(cookies, 'login', options.challenge);
	return json(options, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	const expectedChallenge = takeChallenge(cookies, 'login');
	if (!expectedChallenge) error(400, 'That took too long. Try again.');

	const response = await request.json();
	const passkey = (await readPasskeys()).find(({ id }) => id === response?.id);
	if (!passkey) error(401, 'That passkey is not set up for this site.');

	const result = await verifyAuthenticationResponse({
		response,
		expectedChallenge,
		expectedOrigin: origins,
		expectedRPID: rpID,
		requireUserVerification: true,
		credential: {
			id: passkey.id,
			publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')),
			counter: passkey.counter,
			transports: passkey.transports
		}
	}).catch(() => null);
	if (!result?.verified) error(401, 'That passkey could not be checked. Try again.');

	startSession(cookies, 'passkey');
	return json({ success: true });
};
