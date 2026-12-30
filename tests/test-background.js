"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");const {webcrypto}=require("node:crypto");
let listener, action, urls=[];
const root="chrome-extension://testing/";
const sandbox={crypto:webcrypto,TextEncoder,Date,Map,setTimeout:()=>0,chrome:{runtime:{id:"testing",getURL:p=>root+p,onMessage:{addListener:f=>listener=f}},action:{onClicked:{addListener:f=>action=f}},tabs:{create:async options=>{urls.push(options.url);return {id:17}}}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../background.js"),"utf8"),sandbox);
function send(m,s){return new Promise(resolve=>{const v=listener(m,s,resolve);if(v===false)setImmediate(()=>resolve(undefined));});}
(async()=>{
 action();assert.equal(urls[0],root+"viewer.html");
 const wrong=await send({type:"ASCI_OPEN_XML",xml:"<xml/>"},{id:"evil",tab:{id:1},frameId:0,url:"file:///test.xml"});assert.equal(wrong,undefined);
 const sent=await send({type:"ASCI_OPEN_XML",xml:"<xml/>",name:"test.xml"},{id:"testing",tab:{id:1},frameId:0,url:"file:///test.xml"});assert.equal(sent.ok,true);
 const token=urls.at(-1).split("#")[1];assert.match(token,/^[a-f0-9-]{36}$/);assert.doesNotMatch(urls.at(-1),/xml%3E|test.xml/);
 const refused=await send({type:"ASCI_TAKE_XML",token},{id:"testing",url:"https://example.com/"});assert.equal(refused,undefined);
 const first=await send({type:"ASCI_TAKE_XML",token},{id:"testing",url:urls.at(-1)});assert.equal(first.xml,"<xml/>");assert.equal(first.name,"test.xml");
 const second=await send({type:"ASCI_TAKE_XML",token},{id:"testing",url:urls.at(-1)});assert.equal(second.ok,false);
 console.log("OK: apertura manual, comunicación interna, autorización, token opaco y de un solo uso");
})().catch(e=>{console.error(e);process.exitCode=1;});
