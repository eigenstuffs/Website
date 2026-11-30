/** Site content shared by the home page and the section pages. */

export const freeSystemsUrl = 'https://freesystems.substack.com/';

export const robloxEssayUrl = 'https://freesystems.substack.com/p/inside-the-roblox-casino';

export const politicalAdsEssayUrl =
	'https://freesystems.substack.com/p/building-a-fully-automated-political';

export const email = 'bohrnsen@umich.edu';

export const officeHoursUrl = 'https://calendly.com/bohrnsen-umich/office-hours';

export const cvUrl = '/branden_bohrnsen_cv.pdf';

/** A link in a menu. `newTab` opens it in a new tab, as links off the site do. */
export interface MenuLink {
	label: string;
	href: string;
	newTab?: boolean;
}

/** Pages on this site, in menu order. */
export const pageLinks: MenuLink[] = [
	{ label: 'Blog', href: '/blog' },
	{ label: 'Research', href: '/research' }
];

/** Links that open in a new tab: the CV as a PDF, then profiles elsewhere. */
export const elsewhereLinks: MenuLink[] = [
	{ label: 'CV', href: cvUrl, newTab: true },
	{ label: 'GitHub', href: 'https://github.com/eigenstuffs' },
	{ label: 'X', href: 'https://x.com/eigenstuffs' }
];

export interface Post {
	slug: string;
	title: string;
	/** When it was first written, as YYYY-MM-DD. */
	date: string;
	description: string;
}

/**
 * Blog posts, newest first, in the order they are listed. Each one's text is the Markdown
 * file src/lib/posts/<slug>.md.
 */
export const posts: Post[] = [
	{
		slug: 'heuristics-ai-social-science',
		title: 'Heuristics for social science research with AI',
		date: '2026-11-29',
		description: 'A running list of best practices for using AI in social scientific research.'
	},
	{
		slug: 'readme',
		title: 'README',
		// First written for the site on this day (commit 6708bb9).
		date: '2026-10-04',
		description: 'More about Branden Bohrnsen: research, indie games, and music.'
	}
];

const postSources = import.meta.glob('./posts/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

/** The Markdown text of a post. */
export const postSource = (slug: string) => postSources[`./posts/${slug}.md`];

/** The site in plain Markdown, for agents. */
export const agentLinks = [{ label: 'llms.txt', href: '/llms.txt' }];

export interface WorkItem {
	title: string;
	href?: string;
	meta?: string;
	description: string;
}

/** Published pieces, newest first. These are the Research page. */
export const selectedWork: WorkItem[] = [
	{
		title: 'Building a Fully Automated Political Ads Agency',
		href: politicalAdsEssayUrl,
		meta: 'Free Systems, 2026',
		description:
			'Over the four-week experiment, I traced how agents skirted Meta’s political ad rules, organized into bosses and critics, and cut acquisition costs by more than 50%.'
	},
	{
		title: 'Inside the Roblox Casino',
		href: robloxEssayUrl,
		meta: 'with Andy Hall, Free Systems, 2026',
		description: 'The gambling mechanics hidden inside children’s games.'
	}
];

/** Not shown on the site for now; kept so the text isn't lost. */
export const worksInProgress: WorkItem[] = [
	{
		title: 'Reducing Polarization with Reflective AI',
		meta: 'with Nikola Banovic, Alain Cohn, and Cesi Cruz',
		description:
			'Reflective interventions show promise over conventional fact-checking, but are difficult to scale. We embed a reflective AI dialogue partner directly into a social-media setting—where users typically encounter fact-checks—and measure its effects on complexity awareness and polarization.'
	},
	{
		title: 'Participatory Democracy After AI',
		description:
			'Using a novel, large-scale dataset of public comments, I measure how widely AI is being used in public rulemaking, what it is saying, and how policymakers weigh it.'
	}
];

/** True for links that leave the site (and so open in a new tab). */
export const isExternal = (href: string) => /^https?:/.test(href);
