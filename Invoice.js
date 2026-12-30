"use strict";
// Modelo de datos independiente del navegador. Lee atributos de forma compatible
// con 3.2, 3.3 y 4.0 y usa URI de espacio de nombres, no prefijos fijos.
const Invoice = (() => {
  const CFDI = { "3.2":"http://www.sat.gob.mx/cfd/3", "3.3":"http://www.sat.gob.mx/cfd/3", "4.0":"http://www.sat.gob.mx/cfd/4" };
  const TFD = "http://www.sat.gob.mx/TimbreFiscalDigital";
  const children = (node,name,ns) => Array.from(node?.children || []).filter(x=>
    (!name || x.localName.toLowerCase() === name.toLowerCase()) && (!ns || x.namespaceURI === ns));
  const child = (node,name,ns) => children(node,name,ns)[0];
  const attrs = node => Object.fromEntries(Array.from(node?.attributes || []).filter(a=>a.namespaceURI !== "http://www.w3.org/2000/xmlns/").map(a=>[a.name,a.value]));
  const attr = (node,name) => Array.from(node?.attributes || []).find(a=>!a.namespaceURI && a.localName.toLowerCase()===name.toLowerCase())?.value || "";
  const get = (obj,name) => Object.entries(obj || {}).find(([key])=>key.toLowerCase()===name.toLowerCase())?.[1] || "";
  const tree = (n,depth=0) => {
    if (depth>48) throw new Error("El XML supera la profundidad admitida.");
    return {name:n.localName, ns:n.namespaceURI||"", attrs:attrs(n), children:children(n).map(x=>tree(x,depth+1)),
      text:Array.from(n.childNodes || []).filter(x=>x.nodeType===3 || x.nodeType===4).map(x=>x.nodeValue).join("").trim()};
  };
  function taxes(node,ns) {
    const result = {attrs:attrs(node), traslados:[], retenciones:[]};
    for (const [section,name,key] of [["Traslados","Traslado","traslados"],["Retenciones","Retencion","retenciones"]]){
      for (const t of children(child(node,section,ns),name,ns)) result[key].push(attrs(t));
    }
    return result;
  }
  function payTaxes(node, level, ns) {
    const list = {attrs:attrs(node),traslados:[],retenciones:[]};
    const suffix = level === "DR" ? "DR" : level === "P" ? "P" : "";
    for (const [s,n,k] of [["Traslados","Traslado","traslados"],["Retenciones","Retencion","retenciones"]]) {
      list[k]=children(child(node,s+suffix,ns),n+suffix,ns).map(attrs);
    }
    return list;
  }
  function payments(n) {
    const ns=n.namespaceURI, version=attr(n,"Version");
    const out={version,attrs:attrs(n), totals:attrs(child(n,"Totales",ns)), items:[], detail:tree(n)};
    for(const p of children(n,"Pago",ns)){
      const item={attrs:attrs(p), docs:[], taxes:payTaxes(child(p,version==="2.0"?"ImpuestosP":"Impuestos",ns),version==="2.0"?"P":"",ns)};
      for(const d of children(p,"DoctoRelacionado",ns)) item.docs.push({attrs:attrs(d),taxes:payTaxes(child(d,"ImpuestosDR",ns),"DR",ns)});
      out.items.push(item);
    }
    return out;
  }
  function originalTfd(t) {
    const version=get(t,"Version"), uuid=get(t,"UUID"), date=get(t,"FechaTimbrado"), seal=get(t,"SelloCFD"), cert=get(t,"NoCertificadoSAT");
    if (!version||!uuid||!date||!seal||!cert) return "";
    if(version==="1.0") return "||"+[version,uuid,date,seal,cert].join("|")+"||";
    if(version!=="1.1" || !get(t,"RfcProvCertif")) return "";
    const fields=[version,uuid,date,get(t,"RfcProvCertif")];
    if(get(t,"Leyenda")) fields.push(get(t,"Leyenda"));
    return "||"+[...fields,seal,cert].join("|")+"||";
  }
  function qrData(model){
    const {root,emitter,receiver,tfd,version}=model;
    const id=get(tfd,"UUID"), re=get(emitter,"Rfc"), rr=get(receiver,"Rfc"), total=get(root,"Total"), seal=get(root,"Sello");
    if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)||!re||!rr||!/^\d+(?:\.\d{1,6})?$/.test(total)) return "";
    const [integer,fraction=""]=total.split(".");
    const normal=integer.replace(/^0+(?=\d)/,"");
    if(version==="3.2") {
      if(normal.length>10) return "";
      return "?"+new URLSearchParams({re,rr,tt:normal.padStart(10,"0")+"."+fraction.padEnd(6,"0"),id}).toString();
    }
    if(!seal || seal.length<8 || normal.length>18) return "";
    // Conserva la precisión decimal sin convertir el importe a coma flotante.
    return "https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?"+new URLSearchParams({id,re,rr,tt:normal+"."+fraction.padEnd(6,"0"),fe:seal.slice(-8)}).toString();
  }
  function fromDocument(doc) {
    const root=doc?.documentElement;
    if (!root || doc.doctype || root.localName.toLowerCase()!=="comprobante") throw new Error("El archivo no es un CFDI válido o contiene una declaración DTD.");
    const version=attr(root,"Version"), ns=CFDI[version];
    if (!ns || root.namespaceURI!==ns) throw new Error("Versión o espacio de nombres CFDI no admitido: "+(version||"sin versión")+".");
    const em=child(root,"Emisor",ns), rec=child(root,"Receptor",ns), comp=children(root,"Complemento",ns);
    if(!em||!rec) throw new Error("No se encontró el emisor o el receptor del CFDI.");
    const allComplements=comp.flatMap(c=>children(c));
    const t=allComplements.find(n=>n.namespaceURI===TFD && n.localName==="TimbreFiscalDigital");
    const rootAttrs=attrs(root);
    const model={version,root:rootAttrs,emitter:attrs(em),receiver:attrs(rec),emitterDetails:tree(em),receiverDetails:tree(rec),tfd:attrs(t),taxes:taxes(child(root,"Impuestos",ns),ns),relations:[],concepts:[],payments:[],complements:[],warnings:[]};
    for (const rel of children(root,"CfdiRelacionados",ns)) model.relations.push({type:attr(rel,"TipoRelacion"),ids:children(rel,"CfdiRelacionado",ns).map(n=>attr(n,"UUID"))});
    for (const c of children(child(root,"Conceptos",ns),"Concepto",ns)) model.concepts.push({attrs:attrs(c),taxes:taxes(child(c,"Impuestos",ns),ns),details:children(c).filter(n=>n.localName!=="Impuestos" || n.namespaceURI!==ns).map(n=>tree(n))});
    const global=child(root,"InformacionGlobal",ns); if(global)model.global=attrs(global);
    if(!t || !get(model.tfd,"UUID"))model.warnings.push("No se encontró un timbre fiscal con UUID. Se muestra como comprobante sin timbre.");
    for(const n of allComplements){
      if(n===t)continue;
      const name=n.localName, vn=attr(n,"Version"), cns=n.namespaceURI;
      if(name==="Pagos" && ["http://www.sat.gob.mx/Pagos","http://www.sat.gob.mx/Pagos20"].includes(cns) && ((vn==="1.0"&&cns.endsWith("/Pagos"))||(vn==="2.0"&&cns.endsWith("/Pagos20"))))model.payments.push(payments(n));
      else {
        const recognized=(name==="Nomina" && ((vn==="1.1"&&cns==="http://www.sat.gob.mx/nomina")||(vn==="1.2"&&cns==="http://www.sat.gob.mx/nomina12")))||
          (name==="ComercioExterior" && [["1.0","http://www.sat.gob.mx/ComercioExterior"],["1.1","http://www.sat.gob.mx/ComercioExterior11"],["2.0","http://www.sat.gob.mx/ComercioExterior20"]].some(([v,u])=>vn===v&&cns===u));
        model.complements.push({name,version:vn,supported:recognized,detail:tree(n)});
        if(!recognized)model.warnings.push("Complemento "+name+(vn?" "+vn:"")+": se muestran atributos sin interpretación fiscal específica.");
      }
    }
    model.qr=qrData(model); model.satChain=originalTfd(model.tfd);
    return model;
  }
  function parse(xml) {
    if(typeof xml!=="string" || !xml.trim()) throw new Error("El archivo XML está vacío.");
    if(xml.length>8*1024*1024) throw new Error("El archivo supera el límite de 8 MiB.");
    if(/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("Por seguridad no se admiten XML con DTD o entidades declaradas.");
    const doc=new DOMParser().parseFromString(xml,"application/xml");
    if(doc.getElementsByTagNameNS("http://www.mozilla.org/newlayout/xml/parsererror.xml","parsererror").length || doc.documentElement.localName==="parsererror")throw new Error("El archivo XML no tiene una estructura válida.");
    return fromDocument(doc);
  }
  function amount(value, factor="1", minDecimals=2) {
    // Aritmética decimal exacta basada en BigInt; redondeo a 2 decimales
    // solo para visualización de importes. Conserva cantidad/precio sin truncar cuando corresponda.
    const parseDecimal = v=>{
      const m=/^(-?)(\d+)(?:\.(\d+))?$/.exec(String(v));
      if(!m || (m[2].length+(m[3]||"").length)>80)return null;
      return {n:BigInt(m[1]+m[2]+(m[3]||"")),scale:(m[3]||"").length};
    };
    const a=parseDecimal(value),b=parseDecimal(factor);
    if(!a||!b)return value===""||value==null?"—":String(value);
    const n=a.n*b.n, scale=a.scale+b.scale, neg=n<0n, abs=neg?-n:n;
    const target=Math.max(0,Math.min(6,minDecimals));
    let units;
    if(scale>target){const divisor=10n**BigInt(scale-target);units=(abs+divisor/2n)/divisor;}
    else units=abs*10n**BigInt(target-scale);
    const digits=units.toString().padStart(target+1,"0");
    return (neg&&units!==0n?"-":"")+(target?digits.slice(0,-target):digits).replace(/\B(?=(\d{3})+(?!\d))/g,",")+(target?"."+digits.slice(-target):"");
  }
  return {parse,fromDocument,get,amount,qrData,originalTfd};
})();
if (typeof module !== "undefined") module.exports=Invoice;
