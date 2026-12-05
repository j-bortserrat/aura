# Genera las páginas en ucraniano (uk*.html) a partir de las inglesas, con las traducciones de
# scripts/paginas-uk.json, y pone el desplegable de idiomas en las tres versiones.
# Uso: python3 scripts/generar-paginas-uk.py && node scripts/bake-content.mjs  (el bake rellena talleres y carta en ucraniano).
# Al cambiar un texto en inglés, añade su traducción al JSON: lo que no encuentre lo lista al final.
import re, json, sys
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
T=json.load(open('scripts/paginas-uk.json'))
PAIRS=[('index.html','en.html'),('eventos.html','en-eventos.html'),('visitanos.html','en-visitanos.html'),('galeria.html','en-galeria.html'),
 ('reservas.html','en-reservas.html'),('legal.html','en-legal.html'),('privacidad.html','en-privacidad.html'),('cookies.html','en-cookies.html'),
 ('acoso.html','en-acoso.html'),('amigos.html','en-amigos.html'),('carta.html','en-carta.html')]
ukname=lambda en: 'uk.html' if en=='en.html' else en.replace('en-','uk-',1)
ENS=[e for _,e in PAIRS]
FLAG={'es':('es','ES','Idioma'),'en':('gb','EN','Language'),'uk':('ua','UK','Мова')}
def dropdown(cur,es,en,uk):
    f,code,lab=FLAG[cur]
    def li(l,href,flag,name): return f'<li><a href="{href}" hreflang="{l}"'+(' aria-current="true"' if l==cur else '')+f'><img src="assets/flags/{flag}.svg" alt="" width="20" height="14" />{name}</a></li>'
    return (f'<div class="nav__lang nav__lang--menu" id="langMenu">\n'
     f'        <button type="button" class="lang__btn" aria-haspopup="true" aria-expanded="false" aria-label="{lab}"><img src="assets/flags/{f}.svg" alt="" width="20" height="14" /><span>{code}</span><svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>\n'
     f'        <ul class="lang__list" hidden>{li("es",es,"es","Español")}{li("en",en,"gb","English")}{li("uk",uk,"ua","Українська")}</ul>\n      </div>')
def set_lang(s,cur,es,en,uk):
    s=re.sub(r'<div class="nav__lang[^"]*"[^>]*>.*?</div>', lambda m: dropdown(cur,es,en,uk), s, count=1, flags=re.S)
    s=re.sub(r'[ \t]*<link rel="alternate" hreflang="[^"]+" href="[^"]+" />\n','',s)
    alt=(f'  <link rel="alternate" hreflang="es" href="{es}" />\n  <link rel="alternate" hreflang="en" href="{en}" />\n'
         f'  <link rel="alternate" hreflang="uk" href="{uk}" />\n  <link rel="alternate" hreflang="x-default" href="{es}" />\n')
    s=re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1)+alt, s, count=1)
    return s
ATTRS=('alt','aria-label','title','placeholder','content')
miss=set()
def tr_text(t):
    k=re.sub(r'\s+',' ',t.strip())
    if not k or not re.search('[A-Za-z]{2}',k): return t
    if k in T:
        lead=re.match(r'\s*',t).group(0); trail=re.search(r'\s*$',t).group(0)
        return lead+T[k]+trail
    miss.add(k); return t
def tr_tag(tag):
    def rep(m):
        v=m.group(2)
        return m.group(1)+'="'+(T.get(v.strip(),v))+'"'
    return re.sub(r'\b('+'|'.join(ATTRS)+r')="([^"]*)"', rep, tag)
def translate(s):
    out=[]; skip=False
    for tok in re.split(r'(<[^>]+>)', s):
        if tok.startswith('<'):
            low=tok.lower()
            if low.startswith('<script') or low.startswith('<style'): skip=True
            elif low.startswith('</script') or low.startswith('</style'): skip=False
            out.append(tok if skip else tr_tag(tok))
        else: out.append(tok if skip else tr_text(tok))
    return ''.join(out)
for es,en in PAIRS:
    uk=ukname(en)
    for f,cur in ((es,'es'),(en,'en')):
        s=open(f).read(); open(f,'w').write(set_lang(s,cur,es,en,uk))
    if en=='en-carta.html':  # uk-carta ya existe y se traduce desde el bake
        s=open(uk).read()
    else:
        s=translate(open(en).read())
        s=s.replace('<html lang="en">','<html lang="uk">').replace('content="en_GB"','content="uk_UA"')
        s=re.sub(r'(https://auravalencia\.es/)'+re.escape(en), r'\g<1>'+uk, s)
    # enlaces internos a páginas inglesas -> ucranianas
    for e in ENS: s=s.replace(f'href="{e}"', f'href="{ukname(e)}"').replace(f'href="{e}#', f'href="{ukname(e)}#')
    s=set_lang(s,'uk',es,en,uk)
    open(uk,'w').write(s)
    print(uk)
print('SIN TRADUCIR:', sorted(miss))
