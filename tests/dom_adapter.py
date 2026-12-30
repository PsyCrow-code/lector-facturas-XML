# Adaptador exclusivo de prueba: lxml convierte XML real en una estructura DOM
# mínima para comprobar el modelo JS sin depender de un navegador instalado.
import json,sys
from lxml import etree
def name(tag):
    q=etree.QName(tag);return q.localname,q.namespace
def node(n):
    local,ns=name(n.tag)
    attrs=[]
    for k,v in n.attrib.items():
        l,u=name(k)
        attrs.append(dict(name=l if not u else k,localName=l,namespaceURI=u,value=v))
    kids=[]
    if n.text:kids.append(dict(nodeType=3,nodeValue=n.text))
    for c in n:
        if c.tail:kids.append(dict(nodeType=3,nodeValue=c.tail))
    return dict(localName=local,namespaceURI=ns,attributes=attrs,children=[node(c) for c in n if isinstance(c.tag,str)],childNodes=kids)
try:
    parser=etree.XMLParser(resolve_entities=False,no_network=True,load_dtd=False)
    doc=etree.fromstring(sys.stdin.buffer.read(),parser)
    print(json.dumps(dict(documentElement=node(doc),doctype=bool(doc.getroottree().docinfo.doctype))))
except (etree.XMLSyntaxError,ValueError):
    print(json.dumps(dict(documentElement=dict(localName="parsererror"),doctype=False)))
