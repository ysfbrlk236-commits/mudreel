# resmi API listesinden (current.txt) yalnız gereken sınıfların derleme taslağı
import re,os,shutil
C='''android.app.Activity android.content.Context android.content.ContextWrapper android.view.ContextThemeWrapper android.content.Intent android.content.pm.PackageManager android.content.ContentResolver android.content.res.AssetManager android.graphics.Color android.net.Uri android.os.Build android.os.Build.VERSION android.os.Bundle android.os.BaseBundle android.os.Handler android.os.Looper android.view.Display android.view.Display.Mode android.view.View android.view.View.OnLongClickListener android.view.ViewGroup android.view.ViewGroup.LayoutParams android.view.ViewGroup.MarginLayoutParams android.view.WindowManager android.view.WindowManager.LayoutParams android.view.Window android.webkit.CookieManager android.webkit.JavascriptInterface android.webkit.PermissionRequest android.webkit.RenderProcessGoneDetail android.webkit.ValueCallback android.webkit.WebChromeClient android.webkit.WebChromeClient.CustomViewCallback android.webkit.WebChromeClient.FileChooserParams android.webkit.WebResourceError android.webkit.WebResourceRequest android.webkit.WebResourceResponse android.webkit.WebSettings android.webkit.WebView android.webkit.WebView.HitTestResult android.webkit.WebViewClient android.widget.FrameLayout android.widget.FrameLayout.LayoutParams android.Manifest android.Manifest.permission'''.split()
S=set(C);D={};sup={};txt=open('arac/current.txt').read().split('\n');pkg='';cur=None
for l in txt:
    m=re.match(r'package (?:@\S+ )*([\w.]+) \{',l)
    if m: pkg=m[1];continue
    m=re.match(r'  (?:@\S+(?:\([^)]*\))? )*((?:public |protected |static |abstract |final |sealed )*)(class|interface|enum|@interface) ([\w.]+)(<.*?>)?(.*)\{',l)
    if m:
        cur=pkg+'.'+m[3];e=re.search(r'extends ([\w.]+)',m[5]);sup[cur]=e[1] if e and m[2]=='class' else None
        if cur in S: D[cur]={'mod':m[1],'k':m[2],'gen':m[4] or '','m':[]}
        continue
    if cur in S and l.startswith('    ') : D[cur]['m'].append(l.strip())
miss=S-set(D);print('listede yok:',miss)
def temiz(t):
    t=re.sub(r'@[\w.]+(\((?:[^()]|\([^()]*\))*\))? ?','',t);return t.strip()
JL='Object String CharSequence Integer Float Long Boolean Class Runnable Throwable Void Number Iterable Exception'.split()
def ok(t,gen=()):
    for w in re.findall(r'[A-Za-z_][\w.]*',t):
        if w in ('int','long','float','double','boolean','byte','char','short','void','extends','super') or w in JL or w in gen or w.startswith('java.lang.') or w.startswith('java.util.') and w.count('.')==2 or w.startswith('java.io.'): continue
        if w not in S: return False
    return True
def split(a):
    o=[];d=0;c=''
    for ch in a:
        if ch in '<(':d+=1
        if ch in '>)':d-=1
        if ch==',' and not d: o.append(c);c=''
        else: c+=ch
    if c.strip(): o.append(c)
    return [x.strip() for x in o]
def govde(c,ic=''):
    d=D[c];n=c.split('.')[-1];nest=any(c.rsplit('.',1)[0]==x for x in S);iface=d['k']!='class'
    s=sup.get(c)
    while s and s not in S: s=sup.get(s)
    mod=d['mod'].replace('sealed ','').replace('final ','');mod='public '+('static ' if nest else '')+('abstract ' if 'abstract' in mod and not iface else '')
    if d['k']=='@interface': return f'{mod}@interface {n} {{}}\n'
    gs=set(re.findall(r'\b[A-Z]\b',d['gen']));o=f"{mod}{'interface' if iface else 'class'} {n}{temiz(d['gen'])}"+(f' extends {s}' if s and not iface else '')+' {\n';ctor=0
    for l in d['m']:
        l=temiz(l)
        m=re.match(r'field ((?:(?:public|protected|static|final|deprecated|transient|volatile) )*)([\w.<>\[\], ?]+?) (\w+)(?: = (.*?))?;',l)
        if m and l.startswith('field'):
            if not ok(m[2],gs): continue
            v=m[4];st='static' in m[1]
            if iface: o+=f'  {m[2]} {m[3]} = {v or "null"};\n' if v else '';continue
            if v and v.startswith('0x'): pass
            if v and m[2]=='long': v=v.rstrip('L')+'L'
            if v and m[2]=='float': v=v.rstrip('f')+'f'
            if v is not None and ('Infinity' in v or 'NaN' in v): v=None;
            o+=f"  public {'static ' if st else ''}{'final ' if st and v else ''}{m[2]} {m[3]}{' = '+v if v and st else ''};\n";continue
        m=re.match(r'(method|ctor) (public|protected) (.*?)([\w.]+)\((.*)\)(?: throws ([\w., ]+))?( default .*)?;',l)
        if not m: continue
        pre=m[3];g=re.search(r'<[^>]+>\s',pre)
        args=split(m[5])
        if g and m[1]=='method' and re.match(r'(?:\w+ )*<',pre): continue
        if not all(ok(a.replace('...',''),gs) for a in args): continue
        al=', '.join(f'{a} a{i}' for i,a in enumerate(args));th=[t.strip() for t in (m[6] or '').split(',') if t.strip()];th=[t for t in th if t.startswith('java.')]
        th=' throws '+', '.join(th) if th else ''
        if m[1]=='ctor':
            if len(args)==0: ctor=1
            a=' {}' ; o+=f"  {m[2]} {n}({al}){th} {'{ super(); }' if 1 else a}\n";continue
        w=pre.split();fl=[x for x in w if x in('static','abstract','final','synchronized','default')];r=' '.join(x for x in w if x not in fl)
        if not ok(r,gs): continue
        if iface: o+=f"  {'default ' if 'default' in fl else ''}{r} {m[4]}({al}){th}{' { throw new RuntimeException(); }' if 'default' in fl else ';'}\n" if 'static' not in fl else '';continue
        ab='abstract' in fl
        o+=f"  {m[2]} {'static ' if 'static' in fl else ''}{'abstract ' if ab else ''}{r} {m[4]}({al}){th}{';' if ab else ' { throw new RuntimeException(); }'}\n"
    if not iface and not ctor: o+=f'  protected {n}() {{}}\n'
    for x in sorted(S):
        if x.rsplit('.',1)[0]==c: o+=govde(x)
    return o+'}\n'
shutil.rmtree('app/stub',ignore_errors=True)
for c in C:
    if c.rsplit('.',1)[0] in S: continue
    p,n=c.rsplit('.',1);os.makedirs('app/stub/'+p.replace('.','/'),exist_ok=True);open(f"app/stub/{p.replace('.','/')}/{n}.java",'w').write(f'package {p};\n'+(govde(c).replace('abstract void onLayout(boolean a0, int a1, int a2, int a3, int a4);','void onLayout(boolean a0, int a1, int a2, int a3, int a4) {}') if n=='ViewGroup' else govde(c)))

os.makedirs('app/stub/org/json',exist_ok=True)
open('app/stub/org/json/JSONException.java','w').write('package org.json; public class JSONException extends Exception {}')
open('app/stub/org/json/JSONObject.java','w').write('package org.json; public class JSONObject { public JSONObject(String s) throws JSONException {} public boolean optBoolean(String n){return false;} public double optDouble(String n,double d){return 0;} public static String quote(String s){return null;} }')
