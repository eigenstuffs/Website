import { marked } from 'marked';

/** Markdown to HTML, with links that leave the site opening in a new tab. */
export const renderMarkdown = (source: string) =>
	marked
		.parse(source, { async: false })
		.replaceAll('<a href="http', '<a target="_blank" rel="noopener noreferrer" href="http');
