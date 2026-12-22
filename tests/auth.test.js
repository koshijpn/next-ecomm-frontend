import { get } from 'svelte/store';
import { expect, test, vi } from 'vitest';
import {
	authenticateUser,
	getTokenFromLocalStorage,
	getUserId,
	isLoggedInStore,
	logOut,
	showuser,
	updateUserInfo
} from '../src/utils/auth.js';
import { isHttpUrl } from '../src/utils/url.js';
import { stubFetch } from './helpers.js';

const user = { id: 7, name: 'n', email: 'e@example.com' };

test('signing in stores only the token and user id, and signing out clears them', async () => {
	const fetch = stubFetch(() => [200, { user, accessToken: 'tok' }]);
	expect((await authenticateUser('e@example.com', 'pw')).success).toBe(true);
	expect(fetch.mock.calls[0][0]).toBe('https://backend.test/sign-in');
	expect(JSON.parse(localStorage.getItem('auth'))).toEqual({ token: 'tok', userId: 7 });
	expect(get(isLoggedInStore)).toBe(true);

	logOut();
	expect(getTokenFromLocalStorage()).toBe('');
	expect(getUserId()).toBe('');
	expect(get(isLoggedInStore)).toBe(false);
});

test('a rejected sign-in stores nothing', async () => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	stubFetch(() => [401, { error: 'no' }]);
	expect((await authenticateUser('e@example.com', 'pw')).success).toBe(false);
	expect(localStorage.getItem('auth')).toBeNull();
});

test('the user record is requested with the token and never logged', async () => {
	const log = vi.spyOn(console, 'log').mockImplementation(() => {});
	localStorage.setItem('auth', JSON.stringify({ token: 'tok', userId: 7 }));
	const fetch = stubFetch(() => [200, user]);
	expect(await showuser()).toEqual(user);
	expect(fetch.mock.calls[0][0]).toBe('https://backend.test/users/7');
	expect(fetch.mock.calls[0][1].headers.Authorization).toBe('tok');
	await updateUserInfo();
	expect(log).not.toHaveBeenCalled();
});

test('a rejected user request yields an empty user', async () => {
	localStorage.setItem('auth', JSON.stringify({ token: 'tok', userId: 'u1' }));
	stubFetch(() => [401, { error: 'Unauthorized' }]);
	expect(await showuser()).toEqual({});
});

test('isHttpUrl accepts only http(s) URLs', () => {
	expect(isHttpUrl('https://example.com/a.jpg')).toBe(true);
	expect(isHttpUrl('http://example.com/a.jpg')).toBe(true);
	for (const url of ['javascript:alert(1)', 'data:text/html,x', '', undefined, null]) {
		expect(isHttpUrl(url)).toBe(false);
	}
});

test('no user is requested while signed out', async () => {
	const fetch = stubFetch(() => [200, {}]);
	expect(await showuser()).toEqual({});
	expect(fetch).not.toHaveBeenCalled();
});
