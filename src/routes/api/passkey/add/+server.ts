import { error, json, type Cookies } from '@sveltejs/kit';
import {
	generateRegistrationOptions,
	verifyRegistrationResponse
} from '@simplewebauthn/server';
import type { RequestHandler } from './$types';
import { sessionMethod, setChallenge, startSession, takeChallenge } from '$lib/server/auth';
import { origins, readPasskeys, rpID, writePasskeys, type Passkey } from '$lib/server/passkeys';

export const config = {
	runtime: 'nodejs24.x'
};

/** The password can add the first passkey. After that, only a passkey can add another. */
async function requireAccess(cookies: Cookies): Promise<Passkey[]> {
	const method = sessionMethod(cookies);
	if (!method) error(401, 'Unauthorized');
	const passkeys = await readPasskeys();
	if (passkeys.length && method !== 'passkey') error(403, 'Sign in with your passkey first');
	return passkeys;
}

export const GET: RequestHandler = async ({ cookies }) => {
	const passkeys = await requireAccess(cookies);
	const options = await generateRegistrationOptions({
		rpName: 'Branden Bohrnsen',
		rpID,
		userName: 'Private pages',
		userID: new Uint8Array(Buffer.from('private-pages')),
		excludeCredentials: passkeys.map(({ id, transports }) => ({ id, transports })),
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
	});
	setChallenge(cookies, 'add', options.challenge);
	return json(options, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	const passkeys = await requireAccess(cookies);
	const expectedChallenge = takeChallenge(cookies, 'add');
	if (!expectedChallenge) error(400, 'That took too long. Try again.');

	const result = await verifyRegistrationResponse({
		response: await request.json(),
		expectedChallenge,
		expectedOrigin: origins,
		expectedRPID: rpID,
		requireUserVerification: true
	}).catch(() => null);
	if (!result?.verified) error(400, 'That passkey could not be checked. Try again.');

	const { id, publicKey, counter, transports } = result.registrationInfo.credential;
	await writePasskeys([
		...passkeys,
		{
			id,
			publicKey: Buffer.from(publicKey).toString('base64url'),
			counter,
			transports,
			added: new Date().toISOString()
		}
	]);
	startSession(cookies, 'passkey');
	return json({ success: true });
};
