/*
 * The site as an agent would want it: plain Markdown, in the llms.txt
 * format (https://llmstxt.org). Everything here is assembled from text that
 * already appears on the site, so the two never disagree.
 */
import {
	email,
	officeHoursUrl,
	elsewhereLinks,
	selectedWork,
	posts,
	postSource,
	cvUrl,
	isExternal,
	type WorkItem
} from '$lib/content';

export const prerender = true;

const ORIGIN = 'https://www.branden.zip';

const work = (items: WorkItem[]) =>
	items
		.map((item) => {
			const title = item.href ? `[${item.title}](${item.href})` : item.title;
			const meta = item.meta ? ` (${item.meta})` : '';
			return `- ${title}${meta}: ${item.description}`;
		})
		.join('\n');

export function GET() {
	const body = `# Branden Bohrnsen

> Hello! I study political economy and political behavior using large-scale data and experiments. Lately, I’ve been thinking about how AI will reshape political institutions.

## Published

${work(selectedWork)}

${posts
	.map((post) => `## ${post.title}\n\n${post.date}\n\n${postSource(post.slug).trim().replace(/\n{3,}/g, '\n\n')}\n`)
	.join('\n')}
## Pages

- [Home](${ORIGIN}/)
- [Blog](${ORIGIN}/blog)
${posts.map((post) => `  - [${post.title}](${ORIGIN}/blog/${post.slug}) (${post.date})`).join('\n')}
- [Research](${ORIGIN}/research)
- [CV](${ORIGIN}${cvUrl})

## Contact

- Email: ${email}
- [Office hours](${officeHoursUrl})
${elsewhereLinks
	.filter((link) => isExternal(link.href))
	.map((link) => `- [${link.label}](${link.href})`)
	.join('\n')}
`;

	return new Response(body, {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
