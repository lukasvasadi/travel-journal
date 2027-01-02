type DateStyle = Intl.DateTimeFormatOptions['dateStyle']

// Posts can sit in any subdirectory of src/posts; the filename alone is the slug
export function slugFromPath(path: string) {
	return path.split('/').at(-1)!.replace(/\.md$/, '')
}

export function formatDate(date: string, dateStyle: DateStyle = 'medium', locales = 'en') {
	// Safari gets upset over dashes in the date
	const dateToFormat = new Date(date.replaceAll('-', '/'))
	const dateFormatter = new Intl.DateTimeFormat(locales, { dateStyle })
	return dateFormatter.format(dateToFormat)
}

// Post frontmatter can only store a path string, not an import, so OG image
// URLs are resolved from the bundled asset at request time via this glob.
// Resize covers to prevent link previews from rendering full-size original.
const images = import.meta.glob('/src/lib/images/**/*.jpeg', {
	eager: true,
	query: '?w=1200&format=jpeg',
	import: 'default'
}) as Record<string, string>

export function resolveImage(path: string) {
	const url = images[`/src/lib/images/${path}`]
	if (!url) throw new Error(`Image not found: ${path}`)
	return url
}
