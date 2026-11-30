import { redirect } from '@sveltejs/kit';

/** The README moved into the blog; old links still land on it. */
export function load() {
	redirect(308, '/blog/readme');
}
