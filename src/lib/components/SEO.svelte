<script lang="ts">
	import { url } from '$lib/config'

	export let title: string
	export let image: string
	export let type: 'website' | 'article' = 'website'
</script>

<svelte:head>
	<title>{title}</title>
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	<!-- Link previews require an absolute address -->
	<meta property="og:image" content={new URL(image, url).href} />
</svelte:head>
