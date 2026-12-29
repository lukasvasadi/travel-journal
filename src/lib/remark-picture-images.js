import { visit } from 'unist-util-visit'

const RE_SCRIPT_START = /<script(?:\s[^>]*)?>/

// vite-imagetools needs a fallback format per source extension when generating
// the <picture> "img" tag (mirrors @sveltejs/enhanced-img's own mapping).
/** @type {Record<string, string>} */
const FALLBACK_FORMAT = {
	'.avif': 'png',
	'.gif': 'gif',
	'.heif': 'jpg',
	'.jpeg': 'jpg',
	'.jpg': 'jpg',
	'.png': 'png',
	'.tiff': 'jpg',
	'.webp': 'png'
}

/**
 * Escapes a string for use as a static attribute value in Svelte markup.
 *
 * @param {string} value
 */
function escapeAttr(value) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/{/g, '&#123;')
		.replace(/}/g, '&#125;')
}

/**
 * Rewrites relative markdown images into vite-imagetools imports rendered
 * through the Picture component, instead of relying on <enhanced:img>.
 * An image title (`![alt](./photo.jpg "Caption")`) becomes a figure caption.
 *
 * @param {{ widths?: number[], attributes?: Record<string, string> }} [options]
 */
export default function remarkPictureImages({ widths = [750, 1500], attributes = {} } = {}) {
	const attrsStr = Object.entries(attributes)
		.map(([key, value]) => `${key}="${value}"`)
		.join(' ')

	/** @param {any} tree */
	return function transformer(tree) {
		let scripts = ''
		/** @type {any[]} */
		const unwrap = []

		visit(tree, 'image', (node, _index, parent) => {
			if (!node.url.startsWith('.')) return

			const ext = node.url.slice(node.url.lastIndexOf('.')).toLowerCase()
			const fallback = FALLBACK_FORMAT[ext] ?? 'jpg'
			const importName = `_img${Math.random().toString(36).slice(2, 11)}`

			scripts += `import ${importName} from '${node.url}?w=${widths.join(';')}&format=avif;webp;${fallback}&as=picture';\n`

			const alt = escapeAttr(node.alt ?? '')
			const caption = node.title ? ` caption="${escapeAttr(node.title)}"` : ''
			node.type = 'html'
			node.value = `<Picture picture={${importName}} alt="${alt}"${caption} ${attrsStr} />`

			// A <figure> can't live inside a <p>, so unwrap captioned images once the walk is done
			if (caption && parent?.type === 'paragraph' && parent.children.length === 1) {
				unwrap.push(parent)
			}
		})

		for (const paragraph of unwrap) {
			paragraph.type = 'html'
			paragraph.value = paragraph.children[0].value
			delete paragraph.children
		}

		if (!scripts) return

		let scriptFound = false
		visit(tree, 'html', (node) => {
			if (RE_SCRIPT_START.test(node.value)) {
				scriptFound = true
				node.value = node.value.replace(
					RE_SCRIPT_START,
					/** @param {string} match */
					(match) => `${match}\nimport Picture from '$lib/components/Picture.svelte'\n${scripts}`
				)
			}
		})

		if (!scriptFound) {
			tree.children.push({
				type: 'html',
				value: `<script>\nimport Picture from '$lib/components/Picture.svelte'\n${scripts}</script>`
			})
		}
	}
}
