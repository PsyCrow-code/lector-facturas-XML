"use strict";
// Solo memoria del service worker. Nunca se usa un almacenamiento persistente.
const pending = new Map();
const VIEWER = chrome.runtime.getURL("viewer.html");
const MAX_BYTES = 8 * 1024 * 1024;
const TTL = 30_000;

function purge() {
  const now = Date.now();
  for (const [token, item] of pending) if (now > item.expires) pending.delete(token);
}
chrome.action.onClicked.addListener(() => chrome.tabs.create({url: VIEWER}));
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message || sender.id !== chrome.runtime.id) return false;
  purge();
  if (message.type === "ASCI_OPEN_XML" && sender.tab && sender.frameId === 0 && /^(https:|file:)/.test(sender.url || "")) {
    const xml = message.xml;
    if (typeof xml !== "string" || new TextEncoder().encode(xml).length > MAX_BYTES || pending.size >= 8) {
      respond({ok: false}); return false;
    }
    const token = crypto.randomUUID();
    const item = {xml, name: typeof message.name === "string" ? message.name.slice(0,256) : "CFDI.xml", expires: Date.now()+TTL};
    pending.set(token, item);
    setTimeout(() => pending.delete(token), TTL);
    chrome.tabs.create({url: VIEWER + "#" + token, openerTabId: sender.tab.id})
      .then(() => respond({ok: true}), () => {pending.delete(token); respond({ok: false});});
    return true;
  }
  if (message.type === "ASCI_TAKE_XML" && typeof message.token === "string" && (sender.url === VIEWER + "#" + message.token || sender.url === VIEWER)) {
    const item = pending.get(message.token);
    pending.delete(message.token);
    respond(item ? {ok:true,xml:item.xml,name:item.name} : {ok:false});
  }
  return false;
});
