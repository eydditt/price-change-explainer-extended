export function businessDate(date=new Date()){
  const zone=process.env.APP_TIME_ZONE||'Asia/Kuala_Lumpur';
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${v.year}-${v.month}-${v.day}`;
}
