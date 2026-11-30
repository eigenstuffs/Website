<script>
	import Seo from '$lib/components/Seo.svelte';
	import { marked } from 'marked';
	import source from '$lib/readme.md?raw';

	const html = marked
		.parse(source, { async: false })
		.replaceAll('<a href="http', '<a target="_blank" rel="noopener noreferrer" href="http');
</script>

<Seo title="README" description="More about Branden Bohrnsen: research, indie games, and music." />

<h1 class="visually-hidden">README</h1>

{@html html}
