<script>
	import { PUBLIC_BACKEND_BASE_URL } from '$app/env/public';
	import { uploadMedia } from '../../../utils/s3-uploader.js';
	import { isLoggedInStore, getTokenFromLocalStorage, getUserId } from '../../../utils/auth.js';
	import { goto } from '$app/navigation';

	let isLoading = $state(false);
	let formErrors = $state({});

	async function uploadImage(evt) {
		evt.preventDefault();

		const fileInput = evt.target['fileInput'];
		const file = fileInput.files[0];

		if (!file) {
			alert('Please select a file.');
			return;
		}

		try {
			const [fileName, fileUrl] = await uploadMedia(file);

			const postData = {
				UserID: getUserId(),
				price: parseInt(evt.target['price'].value, 10),
				filename: fileName,
				title: evt.target['title'].value,
				description: evt.target['description'].value,
				url: fileUrl
			};

			isLoading = true;

			const resp = await fetch(PUBLIC_BACKEND_BASE_URL + '/img', {
				method: 'POST',
				mode: 'cors',
				headers: {
					'Content-Type': 'application/json',
					Authorization: getTokenFromLocalStorage()
				},
				body: JSON.stringify(postData)
			});

			if (resp.ok) {
				goto('/');
			} else {
				const res = await resp.json();
				formErrors = res.error;
			}
		} catch (error) {
			console.error(error);
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head></svelte:head>

{#if $isLoggedInStore}
	<main>
		<div class="p40">
			<h1 class="text-center text-3xl font-thin align-middle mb-10">UPLOAD IMAGE</h1>
			<div>
				<form onsubmit={uploadImage}>
					<!-- Input fields for the form -->
					<div class="form-control w-full mt-2">
						<input type="file" name="fileInput" class="mb-10" style="border-width: 0 0 2px 0;" />
						{#if 'fileInput' in formErrors}
							<label class="label" for="fileInput">
								<span class="label-text-alt text-red-500">{formErrors['fileInput']} </span>
							</label>
						{/if}
						<p class="">Price</p>
						<input type="number" name="price" class="mb-10" style="border-width: 0 0 2px 0;" />
						<p>Titles</p>
						<input type="title" name="title" class="mb-10" style="border-width: 0 0 2px 0;" />
						<p>Discription</p>
						<input
							type="description"
							name="description"
							class="mb-10"
							style="border-width: 0 0 2px 0;"
						/>
					</div>
					<div class="form-control w-full mt-4">
						{#if isLoading}
							<div class="flex justify-center mt-5">
								<div
									class="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-12 w-12"
								></div>
							</div>
						{:else}
							<button class="btn-cross">Upload</button>
						{/if}
					</div>
				</form>
			</div>
		</div>
	</main>
{/if}
