import { defineEnvVars } from '@sveltejs/kit/env';

// Inlined at build time, so the build fails when one is not set.
export const variables = defineEnvVars({
	PUBLIC_BACKEND_BASE_URL: { public: true, static: true },
	PUBLIC_AWS_REGION: { public: true, static: true },
	PUBLIC_AWS_BUCKET: { public: true, static: true },
	PUBLIC_IDENTITY_POOL_ID: { public: true, static: true }
});
