<script>
	import Seo from '$lib/components/Seo.svelte';
	import { email, officeHoursUrl, freeSystemsUrl, politicalAdsEssayUrl } from '$lib/content';
</script>

<Seo />

<p>
	Hello! I study political economy and political behavior using
	<span class="nowrap">large-scale</span> data and experiments. Lately, I’ve been thinking about how
	AI will
	<a href={politicalAdsEssayUrl} target="_blank" rel="noopener noreferrer"
		>reshape political institutions</a
	>.
</p>

<p>
	I’m a PhD Fellow at
	<a href={freeSystemsUrl} target="_blank" rel="noopener noreferrer">Free Systems</a> (Stanford GSB
	&amp; Hoover Institution) and a PhD student at the University of Michigan’s Ford School of Public
	Policy.
</p>

<p>
	Feel free to reach out and say hi. You can <a href="mailto:{email}">email me</a> or
	<a href={officeHoursUrl} target="_blank" rel="noopener noreferrer">book time to chat</a>.
</p>
