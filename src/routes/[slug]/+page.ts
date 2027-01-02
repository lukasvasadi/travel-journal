import { error } from '@sveltejs/kit'
import type { Component } from 'svelte'
import type { Post } from '$lib/types'
import { resolveImage, slugFromPath } from '$lib/utils'

type PostModule = { default: Component; metadata: Omit<Post, 'slug'> }

const files = import.meta.glob<PostModule>('/src/posts/**/*.md')
const posts = Object.fromEntries(
	Object.entries(files).map(([path, load]) => [slugFromPath(path), load])
)

export async function load({ params }) {
	if (!Object.hasOwn(posts, params.slug)) error(404)
	const post = await posts[params.slug]()

	return {
		content: post.default,
		meta: { ...post.metadata, image: resolveImage(post.metadata.image) }
	}
}
