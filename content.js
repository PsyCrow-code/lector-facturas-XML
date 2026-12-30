"use strict";
(() => {
  // Los visores XML de Chromium pueden exponer el contenido original dentro de
  // un contenedor o directamente como XMLDocument. No se solicita otra vez por red.
  if (!/\.xml$/i.test(location.pathname)) return;
  const namespace = /^http:\/\/www\.sat\.gob\.mx\/cfd\/[34]$/;
  const serializer = new XMLSerializer();
  const isCfdi = node => node && String(node.localName).toLowerCase() === "comprobante" && namespace.test(node.namespaceURI || "");
  let xml = "";
  if (isCfdi(document.documentElement)) xml = serializer.serializeToString(document);
  else {
    const source = document.getElementById("webkit-xml-viewer-source-xml");
    if (source) {
      const root = Array.from(source.children).find(isCfdi);
      if (root) xml = serializer.serializeToString(root);
      else {
        // Algunos visores serializan los nodos como texto.
        const candidate = source.innerHTML;
        if (candidate) {
          const doc = new DOMParser().parseFromString(candidate, "application/xml");
          if (!doc.doctype && isCfdi(doc.documentElement)) xml = candidate;
        }
        if (!xml && source.textContent.trim().startsWith("<")) {
          const doc = new DOMParser().parseFromString(source.textContent, "application/xml");
          if (!doc.doctype && isCfdi(doc.documentElement)) xml = source.textContent;
        }
      }
    }
  }
  if (!xml || /<!DOCTYPE|<!ENTITY/i.test(xml)) return;
  let name = location.pathname.split("/").pop() || "CFDI.xml";
  try { name = decodeURIComponent(name); } catch {}
  chrome.runtime.sendMessage({type:"ASCI_OPEN_XML", xml, name}).catch(() => {});
})();
