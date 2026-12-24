import type { LayoutServerLoad } from './$types';
import { isAuthenticated } from '$lib/server/auth';

export const load: LayoutServerLoad = ({ cookies, setHeaders }) => {
	setHeaders({ 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'private, no-store' });
	return { authenticated: isAuthenticated(cookies) };
};
