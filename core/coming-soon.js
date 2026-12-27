// Pages that are still being built. Customers are sent to the "Coming soon" page.
// To work on them on a device, open one once with ?test=on; ?test=off hides them again.
// This only keeps visitors out of unfinished pages. It is not a password.
(() => {
  const KEY = 'sc-test-mode';
  const want = new URLSearchParams(location.search).get('test');
  let testing = want === 'on';
  try {
    if (want === 'on') localStorage.setItem(KEY, '1');
    if (want === 'off') localStorage.removeItem(KEY);
    testing = localStorage.getItem(KEY) === '1';
  } catch {}
  if (testing) return;
  document.documentElement.style.display = 'none';
  const page = document.currentScript.dataset.to || 'ai-chatbots.html';
  location.replace(new URL('../' + page, document.currentScript.src));
})();
