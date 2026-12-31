export type Location = {
	name: string
	lat: number
	lng: number
}

export type Post = {
	title: string
	slug: string
	description: string
	date: string
	image: string
	published: boolean
	locations?: Location[]
}
