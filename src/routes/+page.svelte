<script>
	import Seo from '$lib/components/Seo.svelte';
	import { email, officeHoursUrl, freeSystemsUrl } from '$lib/content';
</script>

<Seo
	description="PhD Fellow at Stanford’s Free Systems Lab and PhD student at the University of Michigan studying how AI agents impact political institutions."
/>

<p>
	Hello! I study how AI agents impact political institutions using
	<span class="nowrap">large-scale</span> data and experiments.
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
