import { redirect } from '@sveltejs/kit';
import { cvUrl } from '$lib/content';

/** The CV is the PDF itself now; old links to /cv land on it. */
export function load() {
	redirect(308, cvUrl);
}
