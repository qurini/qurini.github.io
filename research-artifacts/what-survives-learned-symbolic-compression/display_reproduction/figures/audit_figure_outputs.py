"""Check actual final vector files, geometry, fonts, dates, and source integrity."""
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from pypdf import PdfReader

HERE=Path(__file__).resolve().parent
source_hash=hashlib.sha256((HERE/'figure_data.json').read_bytes()).hexdigest()
assert source_hash == 'a730e94ccaea5417e85ddd61eb29d88eed3f425d48d3fc161facf6d03bbdedc0'
checks=[]
manifest=[]
for p in sorted(HERE.glob('figure_*.manifest.json')):
    spec=json.loads(p.read_text(encoding='utf-8'))
    pdf=HERE/(spec['name']+'.pdf'); svg=HERE/(spec['name']+'.svg')
    reader=PdfReader(pdf)
    assert len(reader.pages)==1
    page=reader.pages[0]
    assert abs(float(page.mediabox.width)-spec['width_inches']*72)<.001
    assert abs(float(page.mediabox.height)-spec['height_inches']*72)<.001
    assert '/CreationDate' not in reader.metadata and '/ModDate' not in reader.metadata
    all_fonts=[]
    for ref in page['/Resources']['/Font'].values():
        font=ref.get_object()
        desc=font.get('/FontDescriptor')
        assert desc is not None, (pdf.name,font.get('/BaseFont'))
        assert any(k in desc.get_object() for k in ['/FontFile','/FontFile2','/FontFile3'])
        all_fonts.append(str(font['/BaseFont']))
    sizes=[]; used_fonts=set()
    def visitor(text,cm,tm,font,size):
        if text.strip():
            sizes.append(size); used_fonts.add(str(font['/BaseFont']))
            desc=font.get('/FontDescriptor')
            assert desc is not None
            desc=desc.get_object()
            assert any(key in desc for key in ['/FontFile','/FontFile2','/FontFile3'])
    content=page.extract_text(visitor_text=visitor)
    fraction=float(re.match(r'([0-9.]+)',spec['suggested_include_width']).group(1))
    final_scale=5.5*72*fraction/float(page.mediabox.width)
    assert content.strip() and min(sizes)*final_scale>=9
    for pattern in [r'\b20\d{2}[-/]\d{2}[-/]\d{2}\b',r'\b20\d{6}\b',r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b']:
        assert not re.search(pattern,content)
    xobjs=page.get('/Resources',{}).get('/XObject',{})
    assert all(obj.get_object().get('/Subtype')!='/Image' for obj in xobjs.values())
    tree=ET.fromstring(svg.read_text(encoding='utf-8'))
    assert not tree.findall('.//{http://www.w3.org/2000/svg}image')
    ns='{http://www.w3.org/2000/svg}'
    circles=tree.findall('.//'+ns+'circle')
    paths=tree.findall('.//'+ns+'polyline')
    mark_counts={}
    if spec['name'].startswith('figure_2'):
        assert len(circles)==24 and len(paths)==6
        assert all(len(p.attrib['points'].split())==4 for p in paths)
        assert len({c.attrib['stroke'] for c in circles})==1
        assert not tree.findall('.//*[@stroke-dasharray]')
        channels=['position']
        mark_counts={'saved_budget_observations':24,'series':6}
    elif spec['name'].startswith('figure_3'):
        assert len(circles)==18+12+1  # full range, repeated detail, legend
        assert sorted(len(p.attrib['points'].split()) for p in paths)==[4,6]
        blue_squares=[r for r in tree.findall('.//'+ns+'rect') if r.attrib.get('stroke')=='#0072B2']
        assert len(blue_squares)==2+1  # saved Qwen means, legend
        assert not tree.findall('.//*[@stroke-dasharray]')
        channels=['position','mark_form']
        mark_counts={'pythia_seed_observations':18,'repeated_detail_seeds':12,
                     'pythia_mean_vertices':6,'repeated_detail_mean_vertices':4,
                     'qwen3_means':2,'ccl_min_reference':1}
    else:
        channels=['position','color']
    svg_fonts=[float(x.attrib['font-size']) for x in tree.findall('.//{http://www.w3.org/2000/svg}text')]
    assert min(svg_fonts)>=8
    assert spec['caption_words']<=40 and spec['caption'].index('?') < spec['caption'].index('.')
    # Text rectangles use the same font metrics as the authoring renderer.
    # Record pairwise non-overlap independently of the figure canvas bounds check.
    collisions=[]
    for i,a in enumerate(spec['text_bounds']):
        for b in spec['text_bounds'][i+1:]:
            if min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]) > .2 and min(a[2]+a[4],b[2]+b[4])-max(a[2],b[2]) > .2:
                collisions.append([a[0],b[0]])
    assert not collisions, (spec['name'],collisions)
    checks.append({'name':spec['name'],'status':'PASS','pdf_pages':1,'minimum_font_pt':min(sizes),'minimum_font_at_suggested_iclr_width_pt':min(sizes)*final_scale,'all_font_resources_embedded':sorted(all_fonts),'pdf_fonts_embedded':sorted(used_fonts),'pdf_vector_no_image_objects':True,'svg_vector_editable_text':True,'svg_minimum_font_pt':min(svg_fonts),'dimensions_match':True,'date_text_absent':True,'metadata_dates_absent':True,'caption_words':spec['caption_words'],'caption_question_first':True,'text_rectangle_collisions':collisions})
    checks[-1].update({'figure_data_sha256':source_hash,'source_extract_unchanged':True,
                      'variable_visual_channels':channels,'rendered_data_marks':mark_counts})
    manifest.append({k:v for k,v in spec.items() if k!='text_bounds'}|{'files':{suffix:{'sha256':hashlib.sha256((HERE/(spec['name']+suffix)).read_bytes()).hexdigest()} for suffix in ['.pdf','.svg']}})
(HERE/'FIGURE_QA.json').write_text(json.dumps(checks,indent=2)+'\n',encoding='utf-8')
(HERE/'FIGURE_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print(json.dumps(checks,indent=2))
