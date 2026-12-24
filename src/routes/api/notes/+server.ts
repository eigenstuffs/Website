import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isAuthenticated } from '$lib/server/auth';
import { readFiles, writeFiles, type GistFiles } from '$lib/server/privateGist';

export const config = {
	runtime: 'nodejs24.x'
};

/** Holds the tab order. Dotfiles are never listed as notes. */
const META = '.notes-meta.json';
/** GitHub does not keep empty files, so a blank note is stored as this. */
const BLANK = '<!-- blank note -->';

function requireAuth(cookies: Parameters<typeof isAuthenticated>[0]) {
	if (!isAuthenticated(cookies)) error(401, 'Unauthorized');
}

function requireName(value: unknown): string {
	if (typeof value !== 'string' || !value || value.startsWith('.') || value.includes('/')) {
		error(400, 'That name cannot be used');
	}
	return value;
}

/** Note filenames in tab order; any missing from the saved order go last. */
function tabOrder(files: GistFiles): string[] {
	let saved: unknown;
	try {
		saved = JSON.parse(files[META] ?? '{}').order;
	} catch {
		// A broken order file only costs the order.
	}
	const names = Object.keys(files).filter((name) => !name.startsWith('.'));
	const order = Array.isArray(saved) ? saved.filter((name) => names.includes(name)) : [];
	return [...order, ...names.filter((name) => !order.includes(name)).sort()];
}

const meta = (order: string[]) => ({ content: JSON.stringify({ order }, null, 2) });

function requireUnused(files: GistFiles, name: string) {
	const taken = Object.keys(files).some((file) => file.toLowerCase() === name.toLowerCase());
	if (taken) error(409, 'A tab with that name already exists');
}

export const GET: RequestHandler = async ({ cookies }) => {
	requireAuth(cookies);
	const files = await readFiles();
	const notes = tabOrder(files).map((filename) => ({
		filename,
		content: files[filename].trim() === BLANK ? '' : files[filename]
	}));
	return json({ notes }, { headers: { 'cache-control': 'no-store' } });
};

/** Create a blank note as the last tab. */
export const POST: RequestHandler = async ({ request, cookies }) => {
	requireAuth(cookies);
	const filename = requireName((await request.json()).filename);
	const files = await readFiles();
	requireUnused(files, filename);
	await writeFiles({
		[filename]: { content: BLANK },
		[META]: meta([...tabOrder(files), filename])
	});
	return json({ success: true });
};

/** Save a note's text. */
export const PUT: RequestHandler = async ({ request, cookies }) => {
	requireAuth(cookies);
	const { filename, content } = await request.json();
	if (typeof content !== 'string') error(400, 'Content is required');
	await writeFiles({ [requireName(filename)]: { content: content.trim() ? content : BLANK } });
	return json({ success: true });
};

/** Rename a note, keeping its place among the tabs. */
export const PATCH: RequestHandler = async ({ request, cookies }) => {
	requireAuth(cookies);
	const body = await request.json();
	const filename = requireName(body.filename);
	const newFilename = requireName(body.newFilename);
	const files = await readFiles();
	if (!(filename in files)) error(404, 'Note not found');
	const { [filename]: _renamed, ...others } = files;
	requireUnused(others, newFilename);
	await writeFiles({
		[filename]: { filename: newFilename },
		[META]: meta(tabOrder(files).map((name) => (name === filename ? newFilename : name)))
	});
	return json({ success: true });
};

export const DELETE: RequestHandler = async ({ request, cookies }) => {
	requireAuth(cookies);
	const filename = requireName((await request.json()).filename);
	const files = await readFiles();
	if (filename in files) {
		await writeFiles({
			[filename]: null,
			[META]: meta(tabOrder(files).filter((name) => name !== filename))
		});
	}
	return json({ success: true });
};
