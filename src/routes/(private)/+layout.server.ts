import type { LayoutServerLoad } from './$types';
import { sessionMethod } from '$lib/server/auth';
import { readPasskeys } from '$lib/server/passkeys';

export const load: LayoutServerLoad = async ({ cookies, setHeaders }) => {
	setHeaders({ 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'private, no-store' });
	const method = sessionMethod(cookies);
	return {
		authenticated: method !== null,
		hasPasskey: method === 'passkey' || (await readPasskeys()).length > 0
	};
};
