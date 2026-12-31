"""Run from repo root with Pillow, Lato and sibling html-cleaner-benchmark at 0b1e820."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
bench = Path("../html-cleaner-benchmark")
rows = [line.strip('|').split('|') for line in (bench/'README.md').read_text().splitlines() if line.startswith('| ')][2:14]
names = ['Readability text','Trafilatura','Defuddle','BeautifulSoup text','Siftleaf Semantic','Turndown','html2text','Turndown GFM','Siftleaf Hybrid','Readability HTML','Markdownify','Stripped HTML']
for file,title,cols in [
    ('public-extraction','What did Qwen get right?', [('Exact / 315',4,315),('Strings / 175',2,175),('Pairs / 70',3,70)]),
    ('public-cost','Cleaning time and model input', [('Median ms',6,270),('Tokens',1,1366526)])]:
    img=Image.new('RGB',(1440,960),'white')
    d=ImageDraw.Draw(img)
    def text(x,y,t,size=29,color='#1f2328',anchor='lm'):
        d.text((x,y),str(t),font=ImageFont.truetype('Lato-Bold.ttf',size),fill=color,anchor=anchor)
    text(42,58,title,50)
    text(42,116,'35 public pages   /   105 questions   /   Qwen2.5 Instruct 1.5B, 3B and 7B',29)
    width=1030//len(cols)
    for i,(label,key,limit) in enumerate(cols):
        x=370+i*width
        text(x,186,label)
        for j,(name,row) in enumerate(zip(names,rows,strict=True)):
            y=245+j*54
            accent=name.startswith('Siftleaf')
            if not i:text(42,y,name,29,'#387805' if accent else '#1f2328')
            v=int(row[key].strip().replace(',',''))
            length=width-(172 if key==1 else 120)
            d.rectangle((x,y-10,x+length*v/limit,y+10),fill='#407c0d' if accent else '#8d9daa')
            text(x+width-38,y,f'{v:,}',29,anchor='rm')
    text(42,914,'Over-context prompts scored zero. Cleaner rankings varied by model and grading rule.' if file=='public-extraction' else 'Median cleaning time excludes inference. Tokens are totals across all 35 pages.',26)
    img.save('docs/'+file+'.png')
