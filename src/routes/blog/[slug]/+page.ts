import { error } from '@sveltejs/kit';
import { posts, postSource } from '$lib/content';
import { renderMarkdown } from '$lib/markdown';

export const prerender = true;

export const entries = () => posts.map((post) => ({ slug: post.slug }));

export function load({ params }) {
	const post = posts.find((p) => p.slug === params.slug);
	const source = post && postSource(post.slug);
	if (!post || !source) error(404, 'Not found');
	return { post, html: renderMarkdown(source) };
}
