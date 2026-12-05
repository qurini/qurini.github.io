"""Semantic checks using constructed inputs, without training or network access."""
import numpy as np
import torch
from methods.token_offsets import token_line_numbers, build_token_offsets, apply_aline
from methods.paired_bootstrap import paired_stats

class Pieces:
    pieces = ["first", "\n", "second\n\n", "fourth"]
    def decode(self, ids, skip_special_tokens=False):
        return "".join(self.pieces[i] for i in ids)

tok = Pieces()
assert token_line_numbers([0,1,2,3],tok)==[1,1,2,4]
assert token_line_numbers([],tok)==[]
assert build_token_offsets([0,1,2,3],{"1":"pass","2":"fail","4":"uncheckable"},tok,0.2)==[1.,1.,-1.,-0.2]
assert build_token_offsets([0,1,2,3],{1:"unknown"},tok,0.2)==[0.,0.,0.,0.]
a=torch.tensor([0.5,-0.5])
offsets=torch.tensor([[1.,-1.,-0.2,1.],[0.,1.,-1.,-0.2]])
mask=torch.tensor([[1.,1.,1.,0.],[1.,1.,0.,0.]])
assert apply_aline(a,offsets,0.,mask) is a
assert torch.allclose(apply_aline(a,offsets,0.5,mask),torch.tensor([[1.,0.,0.4,0.5],[-0.5,0.,-0.5,-0.5]]))
for value in [0.,1.,-1.]:
    out=paired_stats(np.full(8,value),np.random.default_rng(0))
    assert out['mean_pp']==100*value
    assert out['ci95.0_pp']==[100*value,100*value]
    assert out['p_boot']==(1. if value==0 else 0.)
d=np.array([1.,0.,-1.,0.,1.,0.,0.,0.])
left=paired_stats(d,np.random.default_rng(0))
right=paired_stats(-d,np.random.default_rng(0))
assert left['mean_pp']==-right['mean_pp']
assert left['p_boot']==right['p_boot']
assert left['ci95.0_pp']==[-right['ci95.0_pp'][1],-right['ci95.0_pp'][0]]
print('18 semantic checks passed on constructed inputs.')
