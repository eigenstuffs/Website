import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isAuthenticated } from '$lib/server/auth';
import { readFiles, writeFiles } from '$lib/server/privateGist';
import { isWeek, type Weeks } from '$lib/private/todo';

export const config = {
	runtime: 'nodejs24.x'
};

const FILE = '.todo.json';

/** Throws if the file is damaged, rather than letting a save replace it. */
async function readWeeks(): Promise<Weeks> {
	const files = await readFiles();
	return files[FILE] ? JSON.parse(files[FILE]).weeks : {};
}

export const GET: RequestHandler = async ({ cookies }) => {
	if (!isAuthenticated(cookies)) error(401, 'Unauthorized');
	return json({ weeks: await readWeeks() }, { headers: { 'cache-control': 'no-store' } });
};

/** Save one week, leaving the others as they are. */
export const PUT: RequestHandler = async ({ request, cookies }) => {
	if (!isAuthenticated(cookies)) error(401, 'Unauthorized');
	const { key, week } = await request.json();
	if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isWeek(week)) error(400, 'Invalid week');
	const weeks = await readWeeks();
	weeks[key] = week;
	await writeFiles({ [FILE]: { content: JSON.stringify({ weeks }, null, 2) } });
	return json({ success: true });
};
