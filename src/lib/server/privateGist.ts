import { getEnv, gistFetch } from './auth';

/** The gist that holds the notes (one file each) and the to-do list. */
export type GistFiles = Record<string, string>;

interface GistFile {
	content?: string;
	truncated?: boolean;
	raw_url?: string;
}

/** Reads every file. Throws on failure, so callers never mistake an outage for empty data. */
export async function readFiles(): Promise<GistFiles> {
	const res = await gistFetch(getEnv('GIST_ID'));
	if (!res.ok) throw new Error(`Gist read failed: ${res.status}`);
	const gist = (await res.json()) as { files?: Record<string, GistFile> };

	const entries = Object.entries(gist.files ?? {}).map(async ([name, file]) => {
		// GitHub cuts large files short here; saving a cut copy would lose the rest.
		if (!file.truncated) return [name, file.content ?? ''];
		const raw = await fetch(file.raw_url!);
		if (!raw.ok) throw new Error(`Gist file read failed: ${raw.status}`);
		return [name, await raw.text()];
	});
	return Object.fromEntries(await Promise.all(entries));
}

type FileChange = { content?: string; filename?: string } | null;

export async function writeFiles(files: Record<string, FileChange>): Promise<void> {
	const res = await gistFetch(getEnv('GIST_ID'), 'PATCH', { files });
	if (!res.ok) throw new Error(`Gist write failed: ${res.status}`);
}
