// CSV cells are quoted for delimiter/newline safety. Untrusted text fields
// additionally neutralise spreadsheet formula prefixes when opened in Excel.
function hasSpreadsheetFormulaPrefix(text){
  let index=0;
  while(index<text.length&&text.charCodeAt(index)<=0x20)index++;
  const first=text[index];
  return first==='='||first==='+'||first==='-'||first==='@';
}

export function csvCell(value,{untrusted=false}={}){
  const text=String(value??'');
  const safe=untrusted&&hasSpreadsheetFormulaPrefix(text)?`'${text}`:text;
  return `"${safe.replaceAll('"','""')}"`;
}
