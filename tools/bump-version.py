#!/usr/bin/env python3
"""Bump the game version safely: only cache params (?v=) and visible version strings, never code comments.
Usage: python3 tools/bump-version.py 0.38.0 0.38.1   (run from the repo root)"""
import re,sys,os
old,new=sys.argv[1],sys.argv[2];root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p=os.path.join(root,'index.html');t=open(p).read()
t=t.replace('?v='+old,'?v='+new);t=re.sub(r'(?<!// )V'+re.escape(old)+r'(?=[<"\'.])','V'+new,t);open(p,'w').write(t)
p=os.path.join(root,'src/base/cutscene.js');t=open(p).read().replace('?v='+old,'?v='+new);open(p,'w').write(t)
for f in ['tests/farm-v142.js','tests/farm-v141.js','tests/base-v150.js']:
  f=os.path.join(root,f);t=open(f).read().replace('V'+old+'"','V'+new+'"').replace('v='+old,'v='+new);open(f,'w').write(t)
print('bumped',old,'->',new)
