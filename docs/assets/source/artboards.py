import sys
HEAD='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;800&amp;family=IBM+Plex+Mono:wght@400;500&amp;display=swap">
<style>
body{{margin:0}}
a{{color:#A44F2C}}a:hover{{color:#1E1A17}}
</style>
</helmet>
'''
TAIL='''
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {vals};
  }}
}}
</script>
</body>
</html>
'''
def mark(size, handle="#1E1A17", label=True):
    aria = 'role="img" aria-label="sandwright mark: a trowel whose blade carries a branch fork"' if label else 'aria-hidden="true"'
    return f'''<svg width="{size}" height="{size}" viewBox="0 0 100 100" {aria}>
  <rect x="44" y="3" width="12" height="27" rx="6" fill="{handle}"></rect>
  <rect x="44.5" y="28" width="11" height="9" fill="#C0623B"></rect>
  <path d="M50 37 L82 55 Q78 83 50 97 Q22 83 18 55 Z" fill="#E3C99A" stroke="#1E1A17" stroke-width="3" stroke-linejoin="round"></path>
  <path d="M50 88 V56 M50 75 L37 62 M50 75 L63 62" stroke="#1E1A17" stroke-width="3.5" stroke-linecap="round" fill="none"></path>
  <circle cx="37" cy="61" r="4.5" fill="#1E1A17"></circle>
  <circle cx="50" cy="54" r="4.5" fill="#1E1A17"></circle>
  <circle cx="63" cy="61" r="4.5" fill="#1E1A17"></circle>
</svg>'''
def wordmark(px, color):
    return f'<span style="font-family: Archivo, system-ui, sans-serif; font-size: {px}px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; text-transform: uppercase; color: {color}">Sandwright</span>'
def scene(w,h,dark):
    d1,d2,d3 = ("#3A302A","#4A3B30","#C0623B") if dark else ("#E3C99A","#D2B07A","#C0623B")
    stake = "#F4EEE6" if dark else "#1E1A17"
    dots = ("#8FBF85","#E3C99A","#E08A66") if dark else ("#4F6B4A","#1E1A17","#C0623B")
    base=h-70
    xs=[w-380,w-270,w-160]
    tops=[base-150,base-200,base-120]
    parts=[f'<path d="M{w-560} {h} Q{w-420} {base-30} {w-260} {base-10} T{w} {base-40} V{h} Z" fill="{d1}"></path>',
           f'<path d="M{w-640} {h} Q{w-440} {base+20} {w-240} {base+30} T{w} {base+10} V{h} Z" fill="{d2}"></path>',
           f'<path d="M{w-700} {h} Q{w-420} {h-24} {w-200} {h-20} T{w} {h-28} V{h} Z" fill="{d3}"></path>']
    for x,t,c in zip(xs,tops,dots):
        parts.append(f'<path d="M{x} {base+12} V{t}" stroke="{stake}" stroke-width="5" stroke-linecap="round"></path>')
        parts.append(f'<circle cx="{x}" cy="{t}" r="11" fill="{c}" stroke="{stake}" stroke-width="4"></circle>')
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-hidden="true" style="position: absolute; inset: 0">\n    '+"\n    ".join(parts)+'\n  </svg>'
def banner(dark, w=1280, h=400, big=False):
    bg,fg,sub,chipbg,chipfg = ("#1E1A17","#F4EEE6","#EDE4D6","#F4EEE6","#1E1A17") if dark else ("#F4EEE6","#1E1A17","#3B342E","#1E1A17","#F4EEE6")
    ms,wm,tg,cm = (160,120,36,22) if big else (112,88,28,18)
    pad = "96px 96px" if big else "64px 80px"
    extra = ''
    if big:
        extra = f'''
    <div style="display: flex; gap: 12px">
      <span style="padding: 8px 16px; border-radius: 4px; border: 2px solid {fg}; font-size: 18px; font-weight: 500">Sandboxed</span>
      <span style="padding: 8px 16px; border-radius: 4px; border: 2px solid {fg}; font-size: 18px; font-weight: 500">Parallel</span>
      <span style="padding: 8px 16px; border-radius: 4px; border: 2px solid {fg}; font-size: 18px; font-weight: 500">No permission prompts</span>
    </div>'''
    return f'''<div style="width: {w}px; height: {h}px; box-sizing: border-box; position: relative; overflow: hidden; background: {bg}; color: {fg}; font-family: Archivo, system-ui, sans-serif">
  {scene(w,h,dark)}
  <div style="position: relative; height: 100%; box-sizing: border-box; padding: {pad}; display: flex; flex-direction: column; justify-content: center; gap: 24px">
    <div style="display: flex; align-items: center; gap: 24px">
      {mark(ms, "#F4EEE6" if dark else "#1E1A17")}
      {wordmark(wm, fg)}
    </div>
    <p style="margin: 0; max-width: {900 if big else 680}px; font-size: {tg}px; font-weight: 500; line-height: 1.3; color: {sub}">Hand it your tasks. Get back a branch for each.</p>{extra}
    <code style="align-self: flex-start; padding: 12px 18px; border-radius: 4px; background: {chipbg}; color: {chipfg}; font-family: 'IBM Plex Mono', monospace; font-size: {cm}px">$ sandwright run --parallel 3 --budget 2h</code>
  </div>
</div>'''
def page(title,body,w,h,vals="{}"):
    return HEAD.format(title=title)+body+TAIL.format(w=w,h=h,vals=vals)

files={}
files['Banner-light.dc.html']=page("sandwright README banner, light",banner(False),1280,400)
files['Banner-dark.dc.html']=page("sandwright README banner, dark",banner(True),1280,400)
files['Social.dc.html']=page("sandwright social preview",banner(False,1280,640,True),1280,640)

tile=lambda bg,inner,size,r: f'<div style="width: {size}px; height: {size}px; border-radius: {r}px; background: {bg}; display: flex; align-items: center; justify-content: center">{inner}</div>'
main=f'''<div style="width: 1440px; height: 900px; box-sizing: border-box; padding: 64px 80px; background: #F4EEE6; color: #1E1A17; font-family: Archivo, system-ui, sans-serif; display: flex; flex-direction: column; gap: 40px">
  <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 48px">
    <div style="display: flex; flex-direction: column; gap: 8px">
      <p style="margin: 0; font-size: 14px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: #5E554C">Identity · Workshop</p>
      <h1 style="margin: 0; font-size: 56px; font-weight: 800; letter-spacing: -0.04em; text-transform: uppercase">Sandwright</h1>
    </div>
    <p style="margin: 0; max-width: 560px; font-size: 17px; line-height: 1.5; color: #3B342E">A wright is a maker. The mark is a trowel, the maker's tool for sand, with a branch fork cut into its blade: each task the loop takes on ends on its own branch.</p>
  </div>
  <div style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 32px; flex-grow: 1">
    <div style="display: grid; grid-template-rows: 1fr 1fr; gap: 32px">
      <div style="border: 2px solid #1E1A17; border-radius: 4px; display: flex; align-items: center; justify-content: center; gap: 28px">
        {mark(128)}
        {wordmark(84,"#1E1A17")}
      </div>
      <div style="background: #1E1A17; border-radius: 4px; display: flex; align-items: center; justify-content: center; gap: 28px">
        {mark(128,"#F4EEE6",False)}
        {wordmark(84,"#F4EEE6")}
      </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 24px">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px">
        <div style="border: 2px solid #1E1A17; border-radius: 4px; height: 220px; display: flex; align-items: center; justify-content: center">{mark(160,"#1E1A17",False)}</div>
        <div style="background: #1E1A17; border-radius: 4px; height: 220px; display: flex; align-items: center; justify-content: center">{mark(160,"#F4EEE6",False)}</div>
      </div>
      <div style="display: flex; align-items: flex-end; gap: 24px">
        {tile("#1E1A17",mark(92,"#F4EEE6",False),128,28)}
        {tile("#E3C99A",mark(48,"#1E1A17",False),64,14)}
        {tile("#1E1A17",mark(26,"#F4EEE6",False),32,7)}
        {tile("#1E1A17",mark(14,"#F4EEE6",False),16,4)}
      </div>
      <p style="margin: 0; font-size: 14px; color: #5E554C">App icon 128 · 64 · favicon 32 · 16</p>
      <div style="margin-top: auto; display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.5; color: #3B342E">
        <p style="margin: 0">The wordmark is Archivo ExtraBold in capitals, tracked tight. In running text the name stays lower case: sandwright.</p>
        <p style="margin: 0">On dark grounds the handle turns paper; the blade never changes.</p>
      </div>
    </div>
  </div>
</div>'''
files['Main.dc.html']=page("sandwright logo",main,1440,900)

system='''<div style="width: 1440px; height: 780px; box-sizing: border-box; padding: 64px 80px; background: #F4EEE6; color: #1E1A17; font-family: Archivo, system-ui, sans-serif; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 56px">
  <div style="display: flex; flex-direction: column; gap: 40px">
    <div style="display: flex; flex-direction: column; gap: 16px">
      <h2 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; text-transform: uppercase">Palette</h2>
      <p style="margin: 0; font-size: 15px; line-height: 1.5; color: #3B342E">Paper, sand, clay and ink, from a workbench. Clay is the one accent: the ferrule, links, one word. Never body text on paper below 18px.</p>
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px">
        <sc-for list="{{ swatches }}" as="s" hint-placeholder-count="8">
          <div style="display: flex; flex-direction: column; gap: 6px">
            <div style="height: 64px; border-radius: 4px; border: 2px solid #1E1A17; background: {{ s.hex }}"></div>
            <span style="font-size: 14px; font-weight: 500">{{ s.name }}</span>
            <span style="font-family: 'IBM Plex Mono', monospace; font-size: 13px; color: #5E554C">{{ s.hex }}</span>
          </div>
        </sc-for>
      </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 14px">
      <h2 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; text-transform: uppercase">Type</h2>
      <span style="font-size: 34px; font-weight: 800; letter-spacing: -0.03em; text-transform: uppercase">Archivo ExtraBold · name</span>
      <span style="font-size: 19px; font-weight: 500; color: #3B342E">Archivo Medium · headings, docs and the dashboard</span>
      <span style="font-family: 'IBM Plex Mono', monospace; font-size: 16px; color: #3B342E">IBM Plex Mono · commands, branches, logs</span>
    </div>
  </div>
  <div style="display: flex; flex-direction: column; gap: 32px">
    <div style="display: flex; flex-direction: column; gap: 16px">
      <h2 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; text-transform: uppercase">The summary, dark</h2>
      <div style="background: #1E1A17; color: #F4EEE6; border-radius: 4px; padding: 22px 26px; font-family: 'IBM Plex Mono', monospace; font-size: 15px; line-height: 1.9; display: flex; flex-direction: column">
        <span style="color: #C9BBA8">$ sandwright run --parallel 3 --budget 2h</span>
        <span><span style="color: #8FBF85">done      </span>  dark-mode.md  3 commits</span>
        <span><span style="color: #E3C99A">incomplete</span>  search.md     1 commit</span>
        <span><span style="color: #E08A66">failed    </span>  fix-login.md  budget exceeded</span>
      </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 16px">
      <h2 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.02em; text-transform: uppercase">The summary, light</h2>
      <div style="background: #FFFFFF; border: 2px solid #1E1A17; border-radius: 4px; padding: 22px 26px; font-family: 'IBM Plex Mono', monospace; font-size: 15px; line-height: 1.9; display: flex; flex-direction: column">
        <span style="color: #5E554C">$ sandwright run --parallel 3 --budget 2h</span>
        <span><span style="color: #4F6B4A">done      </span>  dark-mode.md  3 commits</span>
        <span><span style="color: #8A6420">incomplete</span>  search.md     1 commit</span>
        <span><span style="color: #A44F2C">failed    </span>  fix-login.md  budget exceeded</span>
      </div>
    </div>
  </div>
</div>'''
vals='''{
      swatches: [
        { name: 'Paper', hex: '#F4EEE6' },
        { name: 'Sand', hex: '#E3C99A' },
        { name: 'Dune', hex: '#D2B07A' },
        { name: 'Clay', hex: '#C0623B' },
        { name: 'Moss', hex: '#4F6B4A' },
        { name: 'Stone', hex: '#5E554C' },
        { name: 'Bark', hex: '#3A302A' },
        { name: 'Ink', hex: '#1E1A17' },
      ],
    }'''
files['System.dc.html']=page("sandwright palette, type and CLI",system,1440,780,vals)
for k,v in files.items():
    open(k,'w').write(v)
print(list(files))
