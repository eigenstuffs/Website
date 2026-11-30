<script>
	import Seo from '$lib/components/Seo.svelte';

	const pdf = '/branden_bohrnsen_cv.pdf';
	const viewerSrc = `${pdf}#navpanes=0&view=FitH`;
</script>

<Seo title="CV" description="Curriculum vitae for Branden Bohrnsen." />

<h1 class="visually-hidden">Curriculum vitae</h1>

<p>
	<a href={pdf} download>Download PDF</a>
	<a href={pdf} target="_blank" rel="noopener noreferrer">Open in new tab</a>
</p>

<div class="pdf-frame">
	<iframe src={viewerSrc} title="Curriculum vitae"></iframe>
</div>


<style>
	a + a {
		margin-inline-start: 1.5ch;
	}

	/* The PDF needs more room than the text column, so it alone runs wider,
	   centred on the page. */
	.pdf-frame {
		inline-size: min(46rem, 100vw - 3rem);
		margin-inline: calc((min(46rem, 100vw - 3rem) - 100%) / -2);
		border: 1px solid var(--rule);
	}

	iframe {
		display: block;
		inline-size: 100%;
		block-size: 78dvh;
		min-block-size: 30rem;
		border: 0;
		background: var(--night);
	}
</style>
