import assert from 'node:assert/strict';
import {extractVerseSpeech} from '../js/importKJV.js';
import {markSpeech,speechRanges} from '../js/refinement.js';
class Node {
 constructor(value,children=null,name='span'){this.nodeType=children?1:3;this.nodeValue=value;this.childNodes=children||[];this.localName=name;for(const c of this.childNodes)c.parent=this;}
 get textContent(){return this.nodeType===3?this.nodeValue:this.childNodes.map(c=>c.textContent).join('');}
 set textContent(v){this.childNodes=[txt(v)];this.childNodes[0].parent=this;}
 replaceWith(...nodes){const p=this.parent;p.childNodes.splice(p.childNodes.indexOf(this),1,...nodes);for(const n of nodes)n.parent=p;}
}
const txt=s=>new Node(s), el=(name,...c)=>new Node(null,c,name);
const row=extractVerseSpeech(el('verse',txt('  He said,  '),el('wj',txt('Come. ')),txt(' And he said, '),el('wj',txt('Go.')),txt('  ')));
assert.equal(row.text,'He said, Come. And he said, Go.');
assert.deepEqual(row.speech,[[9,14],[28,31]]);
assert.deepEqual(speechRanges({...row,speech:[[0,999],...row.speech]}),row.speech);
globalThis.document={createElement:n=>el(n),createTextNode:txt};
const root=el('span',txt('He said, '),el('span',txt('Come')),txt('. And he said, '),el('span',txt('Go.')));
markSpeech(root,row,'KJV');assert.equal(root.textContent,row.text);
function red(n){return n.className==='nl-jesus-word'?[n.textContent]:n.childNodes.flatMap(red);}
assert.deepEqual(red(root),['Come','.','Go.']);
assert.equal(root.childNodes[1].localName,'span');
console.log('PASS: XML normalization, multiple speech spans, nested word formatting, text preservation, invalid offsets.');
