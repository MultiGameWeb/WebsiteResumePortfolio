// What this browser has paid for, per template. Kept apart from the draft, so editing the website
// never asks for the money again. The server checks the order id before it publishes a new website.
(() => {
  const key = id => 'sitecraft:receipt:' + id;
  window.SiteCraftReceipt = {
    get(id) { try { return JSON.parse(localStorage.getItem(key(id)) || 'null'); } catch { return null; } },
    set(id, value) { try { localStorage.setItem(key(id), JSON.stringify(value)); } catch {} },
    clear(id) { try { localStorage.removeItem(key(id)); } catch {} }
  };
})();
