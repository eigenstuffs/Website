import { dev } from '$app/environment';
import { readFiles, writeFiles } from './privateGist';

/**
 * Public keys only, so reading this file does not help anyone sign in.
 * Deleting it from the gist turns the password back on, which is the way back
 * in if every passkey is lost.
 */
const FILE = '.passkeys.json';

export interface Passkey {
	id: string;
	publicKey: string;
	counter: number;
	transports?: string[];
	added: string;
}

/** Passkeys are tied to this domain, so a look-alike site cannot use them. */
export const rpID = dev ? 'localhost' : 'branden.zip';
export const origins = dev
	? ['http://localhost:5173']
	: ['https://www.branden.zip', 'https://branden.zip'];

/** Throws if the file cannot be read, so an outage never turns the password back on. */
export async function readPasskeys(): Promise<Passkey[]> {
	const files = await readFiles();
	return files[FILE] ? JSON.parse(files[FILE]).passkeys : [];
}

export async function writePasskeys(passkeys: Passkey[]): Promise<void> {
	await writeFiles({ [FILE]: { content: JSON.stringify({ passkeys }, null, 2) } });
}
