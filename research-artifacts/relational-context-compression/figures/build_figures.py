"""Build P3 figures from exact frozen exports, without scientific reanalysis.

Builds use only the bundled source_data directory. No model calls,
new summaries, confidence intervals, statistical tests, or data rounding.
Coordinate transforms and tick locations are graphical operations only.
"""
import csv
import hashlib
import json
from pathlib import Path
from paper_plot_style import Figure, axis, BLUE, ORANGE, INK, GRAY, LIGHT

HERE = Path(__file__).resolve().parent
WIDTH = 388.08  # 0.98 * 5.5 inches * 72 pt/in
FILES = ['requested_lengths_gpt56sol.json', 'requested_lengths_sonnet5.json', 'frontier_pooled.md', 'frontier_by_dataset.csv', 'frontier_notes.json', 'compiler_summary.json']
CAPTIONS = {'figure_1_budget': 'Do requested budgets predict realized lengths? Among parsed outputs, medians and 10th–90th percentiles exceed the identity line on the Qwen tokenizer; 33 of all 9,600 cells close within 98–100% of target.', 'figure_2_frontier': 'Dataset-balanced modified token-overlap F1 across budget requests. Horizontal means use measured context-token ratios for successful constructions and requested ratios for failures; failures also receive zero F1. Lines connect the recorded points for each encoder. Comparator curves are unavailable.', 'figure_3_compiler': 'Modified token-overlap F1 across requested budgets for the question-agnostic compiler and the budget-targeted pruning baseline. The schematic locates the plan allowance and consumer-text ceiling in the compression procedure. The requests do not establish equal realized token counts. Appendix G reports the complete acceptance decision and unmeasured components.'}
NAMES = {'gpt56sol': 'GPT-5.6 Sol', 'sonnet5': 'Sonnet 5',
         'llama31': 'Llama 3.1', 'mistral7': 'Mistral 7B', 'qwen35': 'Qwen 3.5'}
SHA = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def dump(path, obj):
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def read_json(rel):
    # Preserve the lexical spelling of decimals for direct labels and extracts.
    return json.loads((HERE/'source_data'/rel).read_text(encoding='utf-8'), parse_float=str)


def sources():
    manifest = json.loads((HERE/'SOURCE_MANIFEST.json').read_text(encoding='utf-8'))
    for item in manifest['files']:
        assert SHA(HERE/'source_data'/item['path']) == item['sha256'], item['path']
    return manifest


def extract_data():
    sweeps = []
    for name in ['gpt56sol','sonnet5']:
        raw = read_json(f'requested_lengths_{name}.json')
        points = []
        for r, block in raw['per_requested_ratio'].items():
            points.append({'requested_ratio':r, 'realized_over_full_nl':block['realized_over_full_nl'],
                           'closed_98_to_100':block['closed_98_to_100'],
                           'all_cells':block['n'], 'no_parsed_attempt':block['no_parsed_attempt']})
        sweeps.append({'anchor':name, 'consumer':raw['consumer'], 'points':points})
    lines = (HERE/'source_data/frontier_pooled.md').read_text(encoding='utf-8').splitlines()
    header = [v.strip() for v in lines[0].strip('|').split('|')]
    pooled = [dict(zip(header,[v.strip() for v in line.strip('|').split('|')])) for line in lines[2:] if line.startswith('|')]
    assert len(pooled) == 24
    with (HERE/'source_data/frontier_by_dataset.csv').open(newline='',encoding='utf-8') as f:
        per_dataset = list(csv.DictReader(f))
    assert len(per_dataset) == 72
    notes = read_json('frontier_notes.json')
    compiler = read_json('compiler_summary.json')
    return {'sweeps':sweeps, 'frontier_pooled':pooled, 'frontier_per_dataset':per_dataset,
            'frontier_notes':notes, 'compiler_item1':compiler['item1'],
            'compiler_parts':compiler['parts'], 'compiler_verdict':compiler['verdict'],
            'compiler_scored_datasets':compiler['gold_unavailable']['datasets_scored'],
            'compiler_gold_unavailable':compiler['gold_unavailable'],
            'compiler_x_axis': 'requested_ratio; fixed registered grid; AUC divided by grid width',
            'precision_policy':'Exact exported lexical values retained; no numerical result rounded or recomputed.'}


def legend(fig,x,y,color,kind,label,dash=None):
    fig.line(x,y+3,x+17,y+3,color,1.2,dash)
    fig.marker(x+8.5,y+3,kind,color,color,r=2.2)
    fig.text(x+23,y,label,size=9)


def save_spec(name,obj):
    (HERE/'specs').mkdir(exist_ok=True)
    dump(HERE/'specs'/f'{name}.json',obj)


def fig1(data):
    name='figure_1_budget'
    fig=Figure(name,WIDTH,259)
    fig.text(30,244,'Realized token ratio',size=10,font='PaperBold')
    styles=[(BLUE,'o'),(ORANGE,'s')]
    for i, sweep in enumerate(data['sweeps']):
        left=30+i*196
        col,mark=styles[i]
        fig.text(left+67,225,NAMES[sweep['anchor']],size=10.5,font='PaperBold',anchor='middle')
        X,Y=axis(fig,left,76,139,135,.22,.73,.2,1.3,
                  [(r,str(r)) for r in [.25,.4,.55,.7]],
                  [(r,str(r)) for r in [.2,.5,.8,1.1]],xlabel='Requested token ratio')
        fig.line(X(.25),Y(.25),X(.7),Y(.7),GRAY,.8,[3,2])
        for p in sweep['points']:
            r=float(p['requested_ratio']); v=p['realized_over_full_nl']; x=X(r)
            lo,hi,mid=[Y(float(v[k])) for k in ['p10','p90','median']]
            fig.line(x,lo,x,hi,col,1.2)
            fig.line(x-3,lo,x+3,lo,col,1.2)
            fig.line(x-3,hi,x+3,hi,col,1.2)
            fig.marker(x,mid,mark,col,col,r=2.6)
        counts=', '.join(str(p['realized_over_full_nl']['n']) for p in sweep['points'])
        fig.text(left,34,'Parsed n: '+counts,size=9)
    fig.line(30,15,46,15,GRAY,.8,[3,2]); fig.text(51,12,'identity',size=9)
    fig.text(109,12,'Last parsed outputs; bars show 10th–90th percentiles.',size=9)
    fields=['requested_lengths_{gpt56sol,sonnet5}.json:per_requested_ratio.*.realized_over_full_nl.{median,p10,p90,n}',
            'Public paper Figure 1 and Section 3.4: closure count 33 of 9,600']
    save_spec(name,{'type':'two-panel point-range plot','data':data['sweeps'],
                   'x_axis':'requested_ratio','y_axis':'realized_over_full_nl',
                   'point':'median','range':['p10','p90'],'range_is_confidence_interval':False,
                   'parsed_subset_scope':'last parsed attempt, same Qwen token ruler; no unparsed rows represented'})
    fig.finish(fields,CAPTIONS[name],r'0.98\linewidth')


def fig2(data):
    name='figure_2_frontier'
    fig=Figure(name,WIDTH,232)
    fig.text(27,215,'Modified F1',size=10,font='PaperBold')
    consumers=['llama31','mistral7','qwen35']
    for i, consumer in enumerate(consumers):
        left=27+i*125
        fig.text(left+46,196,NAMES[consumer],size=10,font='PaperBold',anchor='middle')
        X,Y=axis(fig,left,69,92,115,.25,1.12,.3,.6,
                 [(.3,'0.3'),(.7,'0.7'),(1.1,'1.1')],
                 [(r,str(r)) for r in [.3,.4,.5,.6]])
        for anchor,col,mark,dash in [('gpt56sol',BLUE,'o',None),('sonnet5',ORANGE,'s',[3,2])]:
            rows=[p for p in data['frontier_pooled'] if p['consumer']==consumer and p['anchor']==anchor]
            assert len(rows)==4
            points=[(X(float(p['mean_realized_ratio'])),Y(float(p['mean_f1']))) for p in rows]
            fig.polyline(points,col,1.2,dash)
            for x,y in points: fig.marker(x,y,mark,col,col,r=2.5)
    fig.text(WIDTH/2,42,'Mean token ratio',size=10,anchor='middle')
    fig.text(WIDTH/2,29,'(measured; requested on failure)',size=9,anchor='middle')
    legend(fig,80,10,BLUE,'o','GPT-5.6 Sol')
    legend(fig,220,10,ORANGE,'s','Sonnet 5',[3,2])
    fields=['frontier_pooled.md:all 24 supplied mean_realized_ratio/mean_f1 pairs',
            'frontier_notes.json:construction_failure_cells_imputed_at_requested_position',
            'Public paper Figure 2 and Section 3.4: descriptive means and comparator scope']
    save_spec(name,{'type':'three-panel descriptive all-point frontier','data':data['frontier_pooled'],
                   'x_axis':'mean_realized_ratio','y_axis':'mean_f1',
                   'x_axis_display_label':['Mean token ratio','(measured; requested on failure)'],
                   'y_axis_display_label':'Modified F1',
                   'score_definition':'modified token-overlap F1 defined by the saved scoring procedure and manuscript',
                   'pooling':'Supplied D4b unweighted mean of dataset cells; never recomputed here',
                   'point_filter':'none; all 24 supplied points retained',
                   'failure_scope':'66 construction-failure consumer cells retained at F1=0 and requested positions before supplied aggregation',
                   'comparator_frontiers':'unavailable; no dominance claim or new AUC'})
    fig.finish(fields,CAPTIONS[name],r'0.98\linewidth')


def fig3(data):
    name='figure_3_compiler'
    fig=Figure(name,WIDTH,308)
    fig.text(29,292,'Modified F1',size=10,font='PaperBold')
    fig.text(228,292,'From source to answers',size=10,font='PaperBold')
    X,Y=axis(fig,29,117,171,151,.22,.73,0,.5,
             [(r,str(r)) for r in [.25,.4,.55,.7]],
             [(r,str(r)) for r in [0,.1,.2,.3,.4,.5]],xlabel='Requested token ratio')
    item=data['compiler_item1']
    for curve,col,mark,dash in [(item['te_cache_curve'],ORANGE,'s',None),
                               (item['comparator_curves']['longllmlingua'],BLUE,'o',[3,2])]:
        points=[(X(float(r)),Y(float(v))) for r,v in curve.items()]
        fig.polyline(points,col,1.4,dash)
        for x,y in points: fig.marker(x,y,mark,col,col,r=2.6)
    # This panel explains the recorded procedure; it contains no inferred result.
    center=305
    def box(bottom,height,lines,accent=False):
        fig.rect(228,bottom,154,height,fill='#F4F7F6' if accent else 'white',stroke=GRAY,width=.6)
        top=bottom+height-17
        for index,line in enumerate(lines):
            fig.text(center,top-index*13,line,size=9.5 if index==0 else 9,
                     font='PaperBold' if index==0 else 'Paper',anchor='middle')
    def arrow(top,bottom):
        fig.line(center,top,center,bottom+4,GRAY,.8)
        fig.polygon([(center,bottom),(center-3,bottom+5),(center+3,bottom+5)],GRAY)
    box(248,28,['Source units'])
    arrow(248,231)
    box(190,41,['Open compiler plan','Source-sized plan allowance'])
    arrow(190,169)
    box(107,62,['Fixed-content serializer','Requested text ceiling','Longest fitting variant', 'Reject if none fits'],accent=True)
    arrow(107,80)
    fig.text(313,90,'Delivered TE',size=9)
    box(50,30,['Consumer answers'])
    legend(fig,29,29,ORANGE,'s','Open compiler (TE-Cache)')
    legend(fig,29,12,BLUE,'o','LongLLMLingua (budget-targeted)',[3,2])
    fig.text(29,69,'Pooled across in-domain datasets',size=9)
    fig.text(29,56,'and consumer families',size=9)
    fields=['compiler_summary.json:item1.te_cache_curve',
            'compiler_summary.json:item1.comparator_curves.longllmlingua',
            'compiler_summary.json:gold_unavailable.datasets_scored',
            'Public paper Appendix G: requested-grid acceptance definition',
            'Public paper Section 4 and Appendix F: source-sized plan allowance',
            'Public paper Section 4 and Appendix F: fixed-content serialization under the consumer-token ceiling',
            'Public paper Figure 3: longest-fitting variant and rejection rule']
    save_spec(name,{'type':'requested-grid accuracy curves and procedural stage schematic',
                   'data':{'item1':data['compiler_item1']},
                   'x_axis':data['compiler_x_axis'], 'y_axis':'equal-weighted modified token-overlap F1 across datasets and consumers',
                   'comparator':'LongLLMLingua (budget-targeted); realized matching not asserted',
                   'schematic':{'stages':['Source units','Open compiler plan','Fixed-content serializer','Consumer answers'],
                                'plan_allowance':'determined by source unit count and character length',
                                'text_ceiling':'requested consumer-token budget applied after plan construction',
                                'rendering':'longest fitting fixed-content variant; reject if none fits',
                                'meaning':'recorded procedural structure, not a causal decomposition of the score gap'},
                   'failure_scope':'construction-failure, invalid, refusal and over-context cells score F1=0; QASPER absent gold excluded'})
    fig.finish(fields,CAPTIONS[name],r'0.98\linewidth')


def main():
    manifest=sources()
    data=extract_data(); dump(HERE/'figure_data.json',data)
    fig1(data); fig2(data); fig3(data)
    dump(HERE/'CAPTIONS.json',CAPTIONS)
    (HERE/'CAPTIONS.md').write_text('\n\n'.join(f'{name}\n\n{caption}' for name,caption in CAPTIONS.items())+'\n',encoding='utf-8')
    print('Built 3 PDF/SVG figure pairs from exact supplied exports.')


if __name__=='__main__': main()
