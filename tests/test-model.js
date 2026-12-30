"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), {spawnSync}=require("node:child_process");
const dir=__dirname;
global.DOMParser=class {
  parseFromString(xml) {
    const r=spawnSync("python3",[path.join(dir,"dom_adapter.py")],{input:xml,encoding:"utf8"});
    if(r.status!==0)throw Error(r.stderr);
    const doc=JSON.parse(r.stdout);
    doc.getElementsByTagNameNS=()=>[];
    return doc;
  }
};
const I=require("../Invoice.js");
const xml=name=>fs.readFileSync(path.join(dir,"fixtures",name+".xml"),"utf8");
let n=0;
function test(label,fn){fn();console.log("OK:",label);n++;}
test("CFDI 4.0: prefijo alternativo, múltiples relaciones, claves y atributos modernos",()=>{
  const m=I.parse(xml("cfdi40"));
  assert.equal(m.version,"4.0");assert.equal(m.emitter.RegimenFiscal,"601");assert.equal(m.receiver.DomicilioFiscalReceptor,"38980");
  assert.equal(m.relations.length,2);assert.equal(m.global["Año"],"2026");
  assert.equal(m.concepts[0].attrs.Descripcion,"Pieza <b>texto literal</b>");assert.equal(m.concepts[0].taxes.traslados[0].Impuesto,"002");
  assert.equal(m.concepts[0].details[0].attrs.NumeroPedimento,"123456789012345");
});
test("CFDI 4.0: QR y cadena original respetan los datos del timbre",()=>{
  const m=I.parse(xml("cfdi40"));const u=new URL(m.qr);
  assert.equal(u.searchParams.get("tt"),"116.005000");assert.equal(u.searchParams.get("fe"),"12345678");
  assert.equal(u.searchParams.get("id"),m.tfd.UUID);assert.match(m.satChain,/\|AAA010101AAA\|Leyenda de prueba\|ABCDEF12345678\|/);
  const no=I.parse(xml("cfdi40").replace(' Leyenda="Leyenda de prueba"',""));assert.doesNotMatch(no.satChain,/AAA010101AAA\|\|ABCDEF/);
});
test("CFDI 3.2: atributos históricos y QR original",()=>{
  const m=I.parse(xml("cfdi32"));assert.equal(m.version,"3.2");assert.equal(m.concepts[0].attrs.descripcion,"Concepto");
  assert.equal(m.emitterDetails.children[0].attrs.calle,"Calle prueba");assert.match(m.qr,/tt=0000000100.000000/);
  assert.match(m.satChain,/\|AAABBBCCC\|00000000000000000002\|\|$/);
});
test("CFDI 3.3 y Pagos 1.0",()=>{
  const m=I.parse(xml("cfdi33"));assert.equal(m.version,"3.3");assert.equal(m.payments[0].version,"1.0");assert.equal(m.payments[0].items[0].docs[0].attrs.ImpPagado,"50");
  assert.equal(m.payments[0].items[0].taxes.retenciones[0].Impuesto,"001");
});
test("Pagos 2.0: dos pagos, totales e impuestos DR/P separados",()=>{
  const m=I.parse(xml("pagos20")),p=m.payments[0];assert.equal(p.version,"2.0");assert.equal(p.items.length,2);
  assert.equal(p.totals.MontoTotalPagos,"300.00");assert.equal(p.items[0].docs[0].taxes.retenciones[0].ImporteDR,"1.00");
  assert.equal(p.items[0].taxes.traslados[0].ImporteP,"16.00");assert.equal(p.items[0].taxes.retenciones[0].ImporteP,"1.00");
  assert.equal(p.items[1].attrs.Monto,"200.00");assert.equal(m.qr,"");assert.match(m.warnings[0],/timbre/);
});
test("Nómina, comercio exterior y lectura genérica Carta Porte",()=>{
  const m=I.parse(xml("complementos"));assert.equal(m.complements[0].name,"Nomina");assert.equal(m.complements[0].supported,true);
  assert.equal(m.complements[1].version,"2.0");assert.equal(m.complements[1].supported,true);
  assert.equal(m.complements[1].detail.children[1].children[0].attrs.ValorDolares,"50");
  assert.equal(m.complements[2].supported,false);assert.match(m.warnings.join(" "),/CartaPorte/);
});
test("Rechazo de versiones no admitidas y namespaces incorrectos",()=>{
  assert.throws(()=>I.parse(xml("cfdi40").replace('Version="4.0"','Version="5.0"')),/no admitido/);
  assert.throws(()=>I.parse(xml("cfdi40").replace("http://www.sat.gob.mx/cfd/4","urn:fake")),/no admitido/);
});
test("Rechazo de XML inválido, no CFDI, DTD, ausencia de emisor/receptor",()=>{
  for(const v of ["<a>","<otro/>","<!DOCTYPE a [<!ENTITY b 'x'>]><a>&b;</a>",""])assert.throws(()=>I.parse(v));
  assert.throws(()=>I.parse('<Comprobante xmlns="http://www.sat.gob.mx/cfd/4" Version="4.0"/>'),/emisor/);
});
test("Precisión decimal: redondeo y conversión sin coma flotante",()=>{
  assert.equal(I.amount("1234.995"),"1,235.00");assert.equal(I.amount("1.005"),"1.01");
  assert.equal(I.amount("116.005","20.00"),"2,320.10");
  assert.equal(I.amount("0.123456","1",6),"0.123456");assert.equal(I.amount("-1.005"),"-1.01");
  assert.equal(I.amount(""),"—");
});
console.log("TOTAL:",n,"pruebas correctas");
