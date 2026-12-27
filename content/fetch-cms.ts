/**
 * Read from the CMS at build time. A push redeploys the CMS while the website builds,
 * so wait up to about three minutes for it to come back before failing the build.
 */
export async function fetchCms(url: URL, attempts = 18, delay = 10_000): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const last = attempt >= attempts;
    const response = await fetch(url, { headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(10_000) })
      .catch((error: unknown) => { if (last) throw error; });
    if (response && (response.status < 500 || last)) return response;
    console.warn(`The CMS is not ready (${response?.status ?? 'no response'}). Trying again.`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
