import sys
sys.path.insert(0, r'c:\Users\Admin\project01\backend')
from app.ai_service import generate_diagram_from_prompt
from app.diagram_enhancer import DiagramEnhancer as AdvancedDiagramEnhancer
from app.layout_engine import LayoutEngine

prompt = 'Baking Chocolate Cake Process'
print('Generating diagram...')
try:
    diag = generate_diagram_from_prompt(prompt)
    nodes = diag.get('nodes', [])
    edges = diag.get('edges', [])
    print('Nodes count:', len(nodes))
    enhanced = AdvancedDiagramEnhancer.enhance_diagram_complete(nodes, edges, prompt=prompt, add_title=True, colorize=True, add_hierarchy=True)
    en_nodes = enhanced.get('nodes', [])
    en_edges = enhanced.get('edges', [])
    print('Enhanced nodes:', len(en_nodes))
    horiz, _ = LayoutEngine.apply_layout(en_nodes, en_edges, 'hierarchical', 'horizontal')
    vert, _ = LayoutEngine.apply_layout(en_nodes, en_edges, 'hierarchical', 'vertical')
    serp, _ = LayoutEngine.apply_layout(en_nodes, en_edges, 'serpentine', 'horizontal')

    def print_pos(label, arr):
        print('---', label)
        for n in arr[:20]:
            nid = n.get('id')
            pos = n.get('position')
            typ = n.get('type')
            lbl = n.get('data', {}).get('label') if n.get('data') else None
            print(nid, typ, lbl, pos)

    print_pos('hier-horizontal', horiz)
    print_pos('hier-vertical', vert)
    print_pos('serpentine', serp)

except Exception as e:
    print('Error:', e)
    import traceback
    traceback.print_exc()
