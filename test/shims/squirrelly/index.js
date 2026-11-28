// Test-only stand-in for squirrelly 9 covering the syntax LIGA's templates use.
function compile(tpl){
  let code="let o='';\n";
  const re=/\{\{([\s\S]*?)\}\}/g;let last=0,m;
  const lit=s=>"o+="+JSON.stringify(s)+";\n";
  while((m=re.exec(tpl))){code+=lit(tpl.slice(last,m.index));last=re.lastIndex;let t=m[1].trim();
    let x;
    if((x=t.match(/^@if\s*\(([\s\S]*)\)$/)))code+="if("+x[1]+"){\n";
    else if(t==='#else')code+="}else{\n";
    else if(t==='/if'||t==='/each')code+="}\n";
    else if((x=t.match(/^@each\s*\(([\s\S]*?)\)\s*=>\s*(\w+)(?:\s*,\s*(\w+))?$/)))code+="for(const [__i,"+x[2]+"] of ("+x[1]+").entries()){const "+(x[3]||'__j')+"=__i;\n";
    else if(t.startsWith('s:'))code+=lit(m[0]);
    else code+="o+=String(("+t+"));\n";}
  code+=lit(tpl.slice(last))+"return o;";
  return new Function('it',code);
}
module.exports={render:(tpl,data)=>compile(tpl)(data)};
