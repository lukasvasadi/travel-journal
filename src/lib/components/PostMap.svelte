<script lang="ts">
	import { onMount } from 'svelte'
	import type { Map as LeafletMap } from 'leaflet'
	import type { Location } from '$lib/types'

	export let locations: Location[]
	export let caption: string | undefined = undefined

	let container: HTMLElement

	onMount(() => {
		let map: LeafletMap | undefined
		let destroyed = false

		async function createMap() {
			// Leaflet requires the DOM and thereforce cannot be imported during SSR
			const [{ default: L }] = await Promise.all([
				import('leaflet'),
				import('leaflet/dist/leaflet.css')
			])
			if (destroyed) return

			// Prevent map from intercepting page scroll controls
			map = L.map(container, { scrollWheelZoom: false, dragging: !L.Browser.mobile })
			map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')

			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution:
					'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
			}).addTo(map)

			const icon = L.divIcon({ className: 'map-pin', iconSize: [18, 18] })
			for (const { name, lat, lng } of locations) {
				const label = document.createElement('span')
				label.textContent = name
				L.marker([lat, lng], { icon, title: name }).bindPopup(label).addTo(map)
			}

			map.fitBounds(
				locations.map(({ lat, lng }) => [lat, lng]),
				{ padding: [40, 40], maxZoom: 11 }
			)
		}

		// Load Leaflet and its tiles only once the reader gets close
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return
				observer.disconnect()
				createMap()
			},
			{ rootMargin: '400px' }
		)
		observer.observe(container)

		return () => {
			destroyed = true
			observer.disconnect()
			map?.remove()
		}
	})
</script>

<figure>
	<div bind:this={container} role="region" aria-label="Map of places in this post"></div>
	{#if caption}
		<figcaption>{caption}</figcaption>
	{/if}
</figure>

<style>
	div {
		height: 400px;
		margin-bottom: 0.5rem;
		border: 1px solid var(--border-color);
		border-radius: var(--radius);
		/* Keep Leaflet high z-indexes below the site header */
		isolation: isolate;
	}

	figure :global(.leaflet-container) {
		font-family: inherit;
	}

	figure :global(.leaflet-popup-content) {
		font-size: 15px;
	}

	figure :global(.leaflet-bar) {
		border: 1px solid var(--border-color);
	}

	figure :global(.leaflet-bar a:not(.leaflet-disabled)) {
		color: var(--text-color);
	}

	figure :global(.leaflet-bar a) {
		font-weight: 400;
	}

	figure :global(.leaflet-control-attribution),
	figure :global(.leaflet-control-attribution a) {
		color: var(--text-color);
	}

	figure :global(.leaflet-tile-pane) {
		filter: grayscale(0.85) contrast(0.85) brightness(1.08);
	}

	/* Undo the article image styles, which would leave gaps between tiles */
	figure :global(.leaflet-container .leaflet-tile) {
		margin: 0;
		border-radius: 0;
	}

	figure :global(.map-pin) {
		background-color: var(--text-color);
		border: 3px solid white;
		border-radius: 50%;
		box-shadow: 0 1px 4px rgb(0 0 0 / 50%);
	}
</style>
