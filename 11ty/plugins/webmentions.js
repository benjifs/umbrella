import Fetch from '@11ty/eleventy-fetch'
const { URL, WM_TOKEN } = process.env

// Using `eleventy-fetch` instead of fetch to handle caching while testing locally.
// For Netlify, it will still function as regular `fetch` as cache is cleared
// between build.
const fetchWMs = async (url) => {
	return await Fetch(url, {
		duration: '1d',
		type: 'json',
	})
}

export const webmentions = async () => {
	const webmentions = {}
	try {
		const json = await fetchWMs(`${URL}/webmentions?token=${WM_TOKEN}`)
		for (const [target, value] of Object.entries(json)) {
			webmentions[target] = webmentions[target] || []
			webmentions[target] = [ ...webmentions[target], ...value ]
		}
	} catch (err) {
		console.error('Could not fetch webmentions:', err.message)
	}
	return webmentions
}

export const webmentionsPlugin = config => {
	config.addFilter('isBridged', url =>
		Array.from(['/@', 'did:plc']).some(i => (url || '').includes(i)))

	config.addFilter('socials', wms => {
		const grouped = {}
		for (const wm of wms) {
			const target = wm.url?.split('#')[0]
			if (!target) continue
			if (!['like', 'reply', 'repost'].includes(wm.type)) continue
			if (!grouped[target]) grouped[target] = { like: 0, reply: 0, repost: 0 }
			grouped[target][wm.type]++
		}
		return grouped
	})

	config.addGlobalData('webmentions', webmentions)
}
