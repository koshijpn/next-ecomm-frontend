// Image URLs come from other users, so only follow http(s) ones.
export function isHttpUrl(url) {
	try {
		return ['http:', 'https:'].includes(new URL(url).protocol);
	} catch {
		return false;
	}
}
