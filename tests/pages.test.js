import { goto } from '$app/navigation';
import { expect, test, vi } from 'vitest';
import ImagePage from '../src/routes/image/[slug]/+page.svelte';
import EditPage from '../src/routes/image/edit/[slug]/+page.svelte';
import SuccessPage from '../src/routes/payment/success/[slug]/+page.svelte';
import UploadPage from '../src/routes/image/upload/+page.svelte';
import { isLoggedInStore } from '../src/utils/auth.js';
import { render, stubFetch, submit } from './helpers.js';

const uploadMedia = vi.hoisted(() => vi.fn());
vi.mock('../src/utils/s3-uploader.js', () => ({ uploadMedia }));

const image = {
	id: 1,
	UserID: 7,
	price: 5,
	title: 'Title',
	description: '<b id="injected">text</b>',
	url: 'https://example.com/a.jpg'
};
const signIn = (userId) => localStorage.setItem('auth', JSON.stringify({ token: 'tok', userId }));

test('uploading sends the image fields without any user details', async () => {
	uploadMedia.mockResolvedValue(['a.jpg', image.url]);
	signIn(7);
	isLoggedInStore.set(true);
	const fetch = stubFetch(() => [200, {}]);
	const form = render(UploadPage).querySelector('form');
	Object.defineProperty(form.elements.fileInput, 'files', { value: [new File(['x'], 'a.jpg')] });
	submit(form, { price: '5', title: 'T', description: 'D' });

	await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'));
	expect(fetch).toHaveBeenCalledTimes(1);
	const [url, options] = fetch.mock.calls[0];
	expect(url).toBe('https://backend.test/img');
	expect(options.headers.Authorization).toBe('tok');
	expect(JSON.parse(options.body)).toEqual({
		UserID: 7,
		price: 5,
		filename: 'a.jpg',
		title: 'T',
		description: 'D',
		url: image.url
	});
});

test('only the owner sees the edit form', () => {
	signIn(8);
	expect(render(EditPage, { data: { image } }).querySelector('form')).toBeNull();
	document.body.innerHTML = '';
	signIn(7);
	expect(render(EditPage, { data: { image } }).querySelector('form')).not.toBeNull();
});

test('descriptions are shown as text', () => {
	const body = render(ImagePage, { data: { image } });
	expect(body.textContent).toContain(image.description);
	expect(body.querySelector('#injected')).toBeNull();
});

test('checkout uses the configured backend', async () => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	const fetch = stubFetch(() => [500, {}]);
	render(ImagePage, { data: { image } }).querySelector('#checkout-button').click();
	await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
	expect(fetch.mock.calls[0][0]).toBe('https://backend.test/create-checkout-session');
	expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ imageId: 1 });
});

test('the download button only follows http(s) URLs', () => {
	const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
	const press = (url) => {
		document.body.innerHTML = '';
		render(SuccessPage, { data: { image: { ...image, url } } })
			.querySelector('button')
			.click();
	};
	press('javascript:alert(1)');
	expect(click).not.toHaveBeenCalled();
	press(image.url);
	expect(click).toHaveBeenCalledTimes(1);
});
