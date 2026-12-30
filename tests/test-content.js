"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../content.js"),"utf8");
const cfdi={localName:"Comprobante",namespaceURI:"http://www.sat.gob.mx/cfd/4"};
const fake={localName:"html",namespaceURI:"http://www.w3.org/1999/xhtml"};
const xml='<x:Comprobante xmlns:x="http://www.sat.gob.mx/cfd/4" Version="4.0"/>';
function run(root,pathname,source,serialized=xml){
  let message;
  const env={location:{pathname},document:{documentElement:root,getElementById:()=>source},
    XMLSerializer:class{serializeToString(){return serialized;}},
    chrome:{runtime:{sendMessage:async m=>{message=m;}}}};
  vm.runInNewContext(code,env);return message;
}
assert.equal(run(cfdi,"/Prueba.XmL").name,"Prueba.XmL");
assert.equal(run(fake,"/file.xml",{children:[cfdi]}).xml,xml);
assert.equal(run(cfdi,"/readme.txt"),undefined);
assert.equal(run(fake,"/readme.xml"),undefined);
assert.equal(run(cfdi,"/danger.xml",null,"<!DOCTYPE x>"+xml),undefined);
console.log("OK: detección de CFDI local, contenedor Chromium, extensión mixta y rechazo de otros documentos");
