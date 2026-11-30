/*
 * The site as an agent would want it: plain Markdown, in the llms.txt
 * format (https://llmstxt.org). Everything here is assembled from text that
 * already appears on the site, so the two never disagree.
 */
import readme from '$lib/readme.md?raw';
import {
	email,
	officeHoursUrl,
	elsewhereLinks,
	selectedWork,
	type WorkItem
} from '$lib/content';

export const prerender = true;

const ORIGIN = 'https://branden.zip';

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

> Hello! I study how AI agents impact political institutions using large-scale data and experiments.

## Published

${work(selectedWork)}

## README

${readme.trim().replace(/\n{3,}/g, '\n\n')}

## Pages

- [Home](${ORIGIN}/)
- [README](${ORIGIN}/readme)
- [Research](${ORIGIN}/research)
- [CV](${ORIGIN}/cv)

## Contact

- Email: ${email}
- [Office hours](${officeHoursUrl})
${elsewhereLinks.map((link) => `- [${link.label}](${link.href})`).join('\n')}
`;

	return new Response(body, {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
