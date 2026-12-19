"""Generate Montra's scale.css from styles.css: every rule that sets font-size or border-radius,
in the same order and media context, with the value moved onto the type / radius scale.
Run from the app folder:  python tools/gen_scale.py web/styles.css web/scale.css
Same selectors + loaded later = each original declaration is shadowed and the cascade order is kept."""
import re, sys, io

src, out = sys.argv[1], sys.argv[2]
css = io.open(src, encoding='utf-8').read()
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)

FS = {10: 12, 11: 12, 12: 12, 13: 14, 14: 14, 15: 16, 16: 16, 17: 18, 18: 18, 19: 18, 20: 22, 22: 22,
      24: 22, 26: 28, 28: 28, 30: 28, 34: 34, 38: 38, 52: 52}
RD = {3: 8, 6: 8, 8: 8, 10: 8, 11: 14, 12: 14, 13: 14, 14: 14, 15: 14, 16: 14, 18: 22, 22: 22,
      24: 26, 26: 26, 38: 38, 999: 999}
PILL = {'.sw span'}  # radius is half the height: stays a pill
# keep a step between a heading and its neighbour that would otherwise land on the same size
OVR = {'.sec-h': '16px', '.cell-v.md': '18px'}

def px_map(val, table, what):
    def sub(m):
        n = float(m.group(1))
        if n != int(n) or int(n) not in table:
            sys.exit('no %s step for %spx' % (what, m.group(1)))
        return '%dpx' % table[int(n)]
    return re.sub(r'(?<![\w.(-])(\d+(?:\.\d+)?)px', sub, val)

def blocks(text):
    """yield (prelude, body) for top-level blocks"""
    i, n = 0, len(text)
    while i < n:
        j = text.find('{', i)
        if j < 0: return
        depth, k = 1, j + 1
        while depth:
            if text[k] == '{': depth += 1
            elif text[k] == '}': depth -= 1
            k += 1
        yield text[i:j].strip(), text[j + 1:k - 1]
        i = k

def rules(text):
    res = []
    for pre, body in blocks(text):
        decl = []
        for d in body.split(';'):
            if ':' not in d: continue
            p, v = d.split(':', 1)
            p, v = p.strip(), v.strip()
            if p == 'font-size':
                decl.append('font-size: ' + (OVR.get(pre) or (px_map(v, FS, 'font') if 'px' in v else v)))
            elif p == 'border-radius':
                if pre in PILL: v = '999px'
                elif 'calc' not in v and 'px' in v:
                    v = px_map(v, RD, 'radius')
                    if len(set(v.split())) == 1: v = v.split()[0]
                decl.append('border-radius: ' + v)
        if decl: res.append('%s { %s; }' % (pre, '; '.join(decl)))
    return res

lines = []
for pre, body in blocks(css):
    if pre.startswith('@font-face') or pre.startswith('@keyframes'): continue
    if pre.startswith('@media') or pre.startswith('@supports'):
        inner = rules(body)
        if inner: lines.append(pre + ' {\n' + '\n'.join('  ' + r for r in inner) + '\n}')
        continue
    lines += rules('%s{%s}' % (pre, body))

head = """/* Montra type and corner scale (rapi 6). Generated from styles.css: every rule there that sets font-size
   or border-radius is repeated here, same selector, same order, with the value moved onto one scale.
   Type: 12 14 16 18 22 28 34 38 52. Corners: 8 14 22 26, pills 999, the sheet keeps 38.
   Loaded after styles.css, so a font-size or border-radius changed in styles.css is overridden here:
   rerun tools/gen_scale.py after changing one, or delete this file and its <link> to go back to the old sizes. */
"""
io.open(out, 'w', encoding='utf-8', newline='\n').write(head + '\n'.join(lines) + '\n')
print(len(lines), 'rules')
