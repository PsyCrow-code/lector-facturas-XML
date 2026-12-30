"use strict";
(() => {
  const {get,amount}=Invoice;
  let current=null, filename="", request=0;
  const labelMap={Rfc:"RFC",Nombre:"Nombre / razón social",RegimenFiscal:"Régimen fiscal",RegimenFiscalReceptor:"Régimen fiscal",DomicilioFiscalReceptor:"Código postal fiscal",ResidenciaFiscal:"Residencia fiscal",NumRegIdTrib:"Registro tributario",UsoCFDI:"Uso del CFDI",LugarExpedicion:"Lugar de expedición (CP)",Fecha:"Fecha de emisión",FechaTimbrado:"Fecha de timbrado",NoCertificado:"Certificado CSD",NoCertificadoSAT:"Certificado SAT",RfcProvCertif:"RFC del PAC",TipoDeComprobante:"Tipo de comprobante",FormaPago:"Forma de pago",FormaDePago:"Forma de pago (3.2)",MetodoPago:"Método de pago",MetodoDePago:"Método de pago (3.2)",CondicionesDePago:"Condiciones de pago",TipoCambio:"Tipo de cambio",Exportacion:"Exportación",Version:"Versión",UUID:"UUID",Total:"Total",SubTotal:"Subtotal",Descuento:"Descuento",Moneda:"Moneda",ObjetoImp:"Objeto de impuesto",FechaPago:"Fecha de pago",FormaDePagoP:"Forma de pago",MonedaP:"Moneda del pago",TipoCambioP:"Tipo de cambio",Monto:"Monto",NumOperacion:"Número de operación",RfcEmisorCtaOrd:"RFC banco ordenante",NomBancoOrdExt:"Banco extranjero",CtaOrdenante:"Cuenta ordenante",RfcEmisorCtaBen:"RFC banco beneficiario",CtaBeneficiario:"Cuenta beneficiaria",TotalTraslados:"Total de traslados",TotalRetenciones:"Total de retenciones",IdDocumento:"UUID relacionado",Serie:"Serie",Folio:"Folio",MonedaDR:"Moneda del documento",EquivalenciaDR:"Equivalencia",TipoCambioDR:"Tipo de cambio",MetodoDePagoDR:"Método de pago",NumParcialidad:"Parcialidad",ImpSaldoAnt:"Saldo anterior",ImpPagado:"Importe pagado",ImpSaldoInsoluto:"Saldo insoluto",ObjetoImpDR:"Objeto de impuesto",ClaveProdServ:"Clave producto/servicio",NoIdentificacion:"Identificación",Cantidad:"Cantidad",ClaveUnidad:"Clave unidad",Unidad:"Unidad",Descripcion:"Descripción",ValorUnitario:"Valor unitario",Importe:"Importe",Impuesto:"Impuesto",TasaOCuota:"Tasa / cuota",TipoFactor:"Tipo factor",Base:"Base",CURP:"CURP",NumEmpleado:"Número de empleado",NumSeguridadSocial:"NSS"};
  const groupNames={Nomina:"Nómina",ComercioExterior:"Comercio exterior",Percepciones:"Percepciones",Deducciones:"Deducciones",OtrosPagos:"Otros pagos",Incapacidades:"Incapacidades",Mercancias:"Mercancías",Mercancia:"Mercancía",Destinatario:"Destinatario",Domicilio:"Domicilio",DomicilioFiscal:"Domicilio fiscal",ExpedidoEn:"Expedido en",InformacionAduanera:"Información aduanera",CuentaPredial:"Cuenta predial",ACuentaTerceros:"A cuenta de terceros",InformacionGlobal:"Información global",Emisor:"Emisor",Receptor:"Receptor"};
  const el=(tag,cls)=>$("<"+tag+">").addClass(cls||"");
  const node=(tag,value,cls)=>el(tag,cls).text(value===""||value==null?"—":String(value));
  const keyLabel=k=>labelMap[k]||Object.entries(labelMap).find(([x])=>x.toLowerCase()===k.toLowerCase())?.[1]||k.replace(/([a-záéíóú])([A-Z])/g,"$1 $2");
  const lookup=(catalog,v)=>v ? (Object.hasOwn(Catalogos[catalog]||{},v)?v+" · "+Catalogos[catalog][v]:v) : "";
  function formatField(key,value){
    const group={regimenfiscal:"regimenFiscal",regimenfiscalreceptor:"regimenFiscal",usocfdi:"usoCfdi",formapago:"formaPago",formadepagop:"formaPago",metodopago:"metodoPago",metododepagodr:"metodoPago",tipodecomprobante:"tipoDeComprobante",tiporelacion:"tipoRelacion",moneda:"moneda",monedap:"moneda",monedadr:"moneda",objetoimp:"objetoImp",objetoimpdr:"objetoImp",exportacion:"exportacion",impuesto:"impuesto",impuestodr:"impuesto",impuestop:"impuesto",pais:"pais",estado:"estado"};
    return group[key.toLowerCase()]?lookup(group[key.toLowerCase()],value):value;
  }
  function fields(values, keys=null){
    const box=el("div","fields");
    const entries=keys?keys.map(k=>[k,get(values,k)]):Object.entries(values||{}).filter(([k])=>!k.includes(":"));
    for(const [key,value] of entries) if(value!=="" && value!=null){
      box.append(el("div","field").append(node("span",keyLabel(key),"field-label"),node("strong",formatField(key,value),"field-value")));
    }
    return box;
  }
  function section(parent,title){const s=el("section","section").append(node("h2",title));parent.append(s);return s;}
  function table(headers,rows,num=[]){
    const tr=el("tr"); headers.forEach((h,i)=>tr.append(node("th",h,num.includes(i)?"num":"")));
    const b=el("tbody");
    for(const row of rows){const r=el("tr");row.forEach((v,i)=>{const td=el("td",num.includes(i)?"num":"");if(v&&v.jquery)td.append(v);else td.text(v===""||v==null?"—":String(v));r.append(td);});b.append(r);}
    return el("div","table-wrap").append(el("table").append(el("thead").append(tr),b));
  }
  function appendTree(parent,detail,heading=true){
    if(heading)parent.append(node("h3",groupNames[detail.name]||detail.name));
    if(Object.keys(detail.attrs).length)parent.append(fields(detail.attrs));
    if(detail.text)parent.append(node("p",detail.text));
    const groups=new Map();
    for(const n of detail.children){
      const key=n.ns+"|"+n.name;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(n);
    }
    for(const list of groups.values()){
      if(list.length>1 && list.every(n=>n.children.length===0 && !n.text)){
        const keys=Array.from(new Set(list.flatMap(n=>Object.keys(n.attrs))));
        parent.append(node("h4",groupNames[list[0].name]||list[0].name));
        parent.append(table(keys.map(keyLabel),list.map(n=>keys.map(k=>formatField(k,get(n.attrs,k))))));
      }else for(const sub of list){
        const nested=el("div","nested");appendTree(nested,sub,true);parent.append(nested);
      }
    }
  }
  function taxTables(parent,taxes,suffix="",factor="1"){
    const k=key=>key+suffix;
    for(const [title,items] of [["Traslados",taxes.traslados],["Retenciones",taxes.retenciones]]){
      if(!items.length)continue;
      parent.append(node("h4",title));
      const rows=items.map(t=>[lookup("impuesto",get(t,k("Impuesto"))),get(t,k("TipoFactor")),get(t,k("TasaOCuota"))||get(t,"Tasa"),amount(get(t,k("Base")),factor),amount(get(t,k("Importe")),factor)]);
      parent.append(table(["Impuesto","Factor","Tasa / cuota","Base","Importe"],rows,[3,4]));
    }
  }
  function totals(parent,m,factor,currency){
    const box=el("div","total-box");
    for(const [title,value] of [["Subtotal",get(m.root,"SubTotal")],["Descuento",get(m.root,"Descuento")],["Impuestos trasladados",get(m.taxes.attrs,"TotalImpuestosTrasladados")],["Impuestos retenidos",get(m.taxes.attrs,"TotalImpuestosRetenidos")],["Total",get(m.root,"Total")]]){
      if(value==="" && title!=="Total")continue;
      box.append(el("div","total-line"+(title==="Total"?" main":"")).append(node("span",title),node("b",amount(value,factor)+(currency?" "+currency:""))));
    }
    parent.append(box);
  }
  function drawPayment(parent,p){
    const s=section(parent,"Complemento de recepción de pagos · "+p.version);
    if(Object.keys(p.totals).length){s.append(node("h3","Totales en MXN"),fields(p.totals));}
    p.items.forEach((item,i)=>{
      const card=el("div","pay-card");
      card.append(node("h3","Pago "+(i+1)),fields(item.attrs,["FechaPago","FormaDePagoP","MonedaP","TipoCambioP","Monto","NumOperacion","RfcEmisorCtaOrd","NomBancoOrdExt","CtaOrdenante","RfcEmisorCtaBen","CtaBeneficiario"]));
      const extras=Object.fromEntries(Object.entries(item.attrs).filter(([k])=>!["fechapago","formadepagop","monedap","tipocambiop","monto","numoperacion","rfcemisorctaord","nombancoordext","ctaordenante","rfcemisorctaben","ctabeneficiario"].includes(k.toLowerCase())));if(Object.keys(extras).length)card.append(fields(extras));
      if(item.docs.length){
        card.append(node("h4","Documentos relacionados"));
        const rows=item.docs.map(d=>{const a=d.attrs;return [get(a,"IdDocumento"),[get(a,"Serie"),get(a,"Folio")].filter(Boolean).join(" "),get(a,"MonedaDR"),get(a,"EquivalenciaDR")||get(a,"TipoCambioDR"),get(a,"NumParcialidad"),amount(get(a,"ImpSaldoAnt")),amount(get(a,"ImpPagado")),amount(get(a,"ImpSaldoInsoluto"))]});
        card.append(table(["UUID","Serie / folio","Moneda","Equiv. / TC","Parcialidad","Saldo anterior","Pagado","Saldo insoluto"],rows,[4,5,6,7]));
        item.docs.forEach(d=>{
          const detail=el("div","nested").append(node("h4","Documento "+get(d.attrs,"IdDocumento")),fields(d.attrs,["MetodoDePagoDR","ObjetoImpDR"]));
          taxTables(detail,d.taxes,"DR");if(detail.find(".field,.table-wrap").length)card.append(detail);
        });
      }
      if(Object.keys(item.taxes.attrs).length)card.append(fields(item.taxes.attrs));
      taxTables(card,item.taxes,p.version==="2.0"?"P":"");s.append(card);
    });
  }
  function render(m,convert=false){
    const root=$("#invoice").empty().prop("hidden",false);
    const factor=convert?get(m.root,"TipoCambio"):"1";
    const currency=convert?"MXN":get(m.root,"Moneda");
    const folio=[get(m.root,"Serie"),get(m.root,"Folio")].filter(Boolean).join(" ");
    const type=lookup("tipoDeComprobante",get(m.root,"TipoDeComprobante"));
    const title=type?type.replace(/^[A-Z] · /,""):"Comprobante fiscal";
    root.append(el("div","invoice-head").append(el("div").append(node("h1",title),node("div",folio||"Sin serie / folio","folio"),node("div","CFDI "+m.version,"muted")),el("div","grand").append(node("span","Total"+(currency?" · "+currency:""),"caption"),node("div",amount(get(m.root,"Total"),factor),"value"))));
    for(const warning of m.warnings)root.append(node("div",warning,"warning"));
    const parties=el("div","party-grid");
    for(const [heading,part,detail,keys] of [["Emisor",m.emitter,m.emitterDetails,["Rfc","RegimenFiscal"]],["Receptor",m.receiver,m.receiverDetails,["Rfc","RegimenFiscalReceptor","DomicilioFiscalReceptor","UsoCFDI","ResidenciaFiscal","NumRegIdTrib"]]]){
      const box=el("div","party").append(node("h2",heading),node("div",get(part,"Nombre")||"Nombre no informado","party-name"),fields(part,keys));
      const other=Object.fromEntries(Object.entries(part).filter(([k])=>!["nombre",...keys.map(x=>x.toLowerCase())].includes(k.toLowerCase())));
      if(Object.keys(other).length)box.append(fields(other));
      detail.children.forEach(n=>appendTree(box,n));parties.append(box);
    }
    root.append(parties);
    section(root,"Datos del comprobante").append(fields({...m.root,UUID:get(m.tfd,"UUID")},["UUID","Fecha","LugarExpedicion","Moneda","TipoCambio","FormaPago","MetodoPago","FormaDePago","MetodoDePago","NumCtaPago","CondicionesDePago","Exportacion","NoCertificado"]));
    if(m.global)section(root,"Información global").append(fields(m.global));
    if(m.relations.length){const rel=section(root,"CFDI relacionados");m.relations.forEach(r=>{rel.append(node("h3",lookup("tipoRelacion",r.type)));r.ids.forEach(id=>rel.append(node("div",id)));});}
    if(m.concepts.length){
      const sec=section(root,"Conceptos");
      const rows=m.concepts.map((c,i)=>{
        const a=c.attrs, desc=el("div","desc").append(node("div",get(a,"Descripcion")));
        if(get(a,"NoIdentificacion"))desc.append(node("div","ID: "+get(a,"NoIdentificacion"),"secondary"));
        if(get(a,"ObjetoImp"))desc.append(node("div",lookup("objetoImp",get(a,"ObjetoImp")),"secondary"));
        const price=get(a,"ValorUnitario"),dec=Math.max(2,Math.min(6,(price.split(".")[1]||"").length));
        return [get(a,"Cantidad"),get(a,"ClaveProdServ"),[get(a,"ClaveUnidad"),get(a,"Unidad")].filter(Boolean).join(" · "),desc,amount(price,factor,dec),amount(get(a,"Importe"),factor),amount(get(a,"Descuento"),factor)];
      });
      const tab=table(["Cantidad","Clave SAT","Unidad","Descripción","Valor unitario","Importe","Descuento"],rows,[0,4,5,6]);
      const body=tab.find("tbody"), original=body.children().toArray();
      m.concepts.forEach((c,i)=>{
        if(c.taxes.traslados.length||c.taxes.retenciones.length||c.details.length){
          const td=el("td").attr("colspan",7);taxTables(td,c.taxes,"",factor);c.details.forEach(d=>appendTree(td,d));
          $(original[i]).after(el("tr","detail-row").append(td));
        }
      });
      sec.append(tab);
    }
    const summary=section(root,"Resumen de importes");
    const grid=el("div","tax-summary"), tax=el("div");taxTables(tax,m.taxes,"",factor);grid.append(tax);
    const sum=el("div");totals(sum,m,factor,currency);grid.append(sum);summary.append(grid);
    for(const p of m.payments)drawPayment(root,p);
    for(const c of m.complements){const s=section(root,(groupNames[c.name]||c.name)+(c.version?" · "+c.version:""));appendTree(s,c.detail,false);}
    const stamp=section(root,"Timbre fiscal y sellos");
    stamp.append(fields(m.tfd,["Version","UUID","FechaTimbrado","RfcProvCertif","NoCertificadoSAT","Leyenda"]));
    const stampGrid=el("div","stamp");const qr=el("div");
    if(m.qr){
      const box=el("div","qr").attr("aria-label","Código QR del comprobante");qr.append(box);
      try{new QRCode(document,box[0],{text:m.qr,width:152,height:152,correctLevel:QRCode.CorrectLevel.M});}catch{box.text("No fue posible crear el código QR.");}
    }else qr.append(node("p","Código QR no disponible.","muted"));
    const seals=el("div");
    for(const [label,value] of [["Sello digital del CFDI",get(m.root,"Sello")],["Sello digital del SAT",get(m.tfd,"SelloSAT")],["Cadena original del timbre fiscal",m.satChain]]){
      if(value)seals.append(el("div","long-field").append(node("strong",label),node("div",value)));
    }
    stampGrid.append(qr,seals);stamp.append(stampGrid);
    root.append(node("p","Representación visual del XML. No verifica vigencia, sellos, certificados ni cumplimiento fiscal ante el SAT. Los importes se muestran según los datos declarados; conversiones a MXN son informativas.","disclaimer"));
  }
  function showError(message){$("#error").text(message).prop("hidden",false);current=null;$("#invoice,#controls").prop("hidden",true);$("#invoice").empty();$("#empty").prop("hidden",false);$("#print").prop("disabled",true);document.title="Visor ASCI de facturas XML";}
  function load(xml,name){
    try{
      const model=Invoice.parse(xml);current=model;filename=name||"CFDI.xml";
      $("#filename").text(filename);$("#empty,#error").prop("hidden",true);$("#controls").prop("hidden",false);$("#print").prop("disabled",false);
      $("#fx").prop("checked",false);
      const rate=get(model.root,"TipoCambio"),c=get(model.root,"Moneda");
      $("#fx-label").prop("hidden",!(c&&c!=="MXN"&&c!=="XXX"&&/^\d+(?:\.\d+)?$/.test(rate)&&Number(rate)>0));
      document.title=(get(model.root,"Folio")||get(model.tfd,"UUID")||filename)+" | Visor ASCI";
      render(model);
    }catch(e){showError(e.message||"No se pudo leer el comprobante.");}
  }
  async function openFile(file){
    const id=++request;
    if(!file)return;
    try{
      if(file.size>8*1024*1024)throw new Error("El archivo supera el límite de 8 MiB.");
      const buffer=await file.arrayBuffer();if(id!==request)return;
      const bytes=new Uint8Array(buffer);
      let encoding="utf-8";
      if(bytes[0]===255&&bytes[1]===254||bytes[0]===60&&bytes[1]===0)encoding="utf-16le";
      else if(bytes[0]===254&&bytes[1]===255||bytes[0]===0&&bytes[1]===60)encoding="utf-16be";
      else {
        const decl=new TextDecoder("ascii").decode(bytes.slice(0,250)).match(/<\?xml[^?]*encoding\s*=\s*["']([^"']+)["']/i);
        if(decl)encoding=decl[1];
      }
      // Evita renderizar texto mal decodificado.
      load(new TextDecoder(encoding,{fatal:true}).decode(buffer),file.name);
    }catch(e){if(id===request)showError(e.message||"No se pudo abrir el archivo.");}
  }
  $("#open,#choose").on("click",()=>$("#file").trigger("click"));
  $("#file").on("change",function(){const f=this.files[0];this.value="";if(f)openFile(f);});
  $("#print").on("click",()=>window.print());
  $("#fx").on("change",function(){if(current)render(current,this.checked);});
  $(document).on("dragover",e=>{e.preventDefault();$("body").addClass("dragging");});
  $(document).on("dragleave",e=>{if(!e.relatedTarget)$("body").removeClass("dragging");});
  $(document).on("drop",e=>{
    e.preventDefault();$("body").removeClass("dragging");const file=e.originalEvent.dataTransfer.files[0];if(file)openFile(file);
  });
  $(async()=>{
    const token=location.hash.slice(1);
    if(/^[a-f0-9-]{36}$/i.test(token)){
      const id=++request;
      try{
        const response=await chrome.runtime.sendMessage({type:"ASCI_TAKE_XML",token});
        history.replaceState(null,"",location.pathname);
        if(id!==request)return;
        if(response?.ok)load(response.xml,response.name);
        else showError("No fue posible recuperar el XML automáticamente. Selecciónalo manualmente.");
      }catch{if(id===request)showError("No fue posible recuperar el XML automáticamente. Selecciónalo manualmente.");}
    }
  });
})();
