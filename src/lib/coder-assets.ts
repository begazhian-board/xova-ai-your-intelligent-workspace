import type { SiteSpec } from "./coder-spec";

// Curated pairs keep light/dark contrast independent of model-generated text.
export const colors = {
  pine: ["#103e35", "#daf4ac", "#f6f8ef"],
  indigo: ["#24175b", "#dccbff", "#f7f5ff"],
  clay: ["#6a2518", "#ffb790", "#fff8ed"],
  ocean: ["#073850", "#9eeadf", "#f0f8fc"],
  berry: ["#551739", "#ffb7c8", "#fff6f8"],
  graphite: ["#1c2024", "#f8dc76", "#faf8f1"],
};

export function art(spec: SiteSpec, index: number) {
  const [ink, accent, paper] = colors[spec.palette] as [string, string, string];
  const fill = [accent, paper, "#ffa282", "#82d5cb"][index % 4];
  const symbols = [
    "M120 95l78 65-78 65M230 225h122",
    "M112 90H368V230H112ZM112 131H368M198 131V230",
    "M226 80h-23q-21 0-21 24v30q0 26-35 26 35 0 35 26v30q0 24 21 24h23M260 80h23q21 0 21 24v30q0 26 35 26-35 0-35 26v30q0 24-21 24h-23",
    "M240 66 350 122 240 178 130 122ZM130 163l110 56 110-56M130 204l110 56 110-56",
    "M122 227H360M153 193v-34M213 193V94M273 193v-53M333 193V63",
    "M151 102H329Q364 120 374 225L308 199H172L106 225Q116 120 151 102ZM177 131v40M157 151h40M281 160h2M310 140h2",
  ];
  const shape = {
    code: index
      ? `<circle cx="240" cy="160" r="146" fill="${fill}"/><path d="${symbols[index - 1]}" fill="none" stroke="${ink}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>`
      : `<rect x="67" y="61" width="342" height="212" rx="18" fill="${paper}"/><path d="M67 101H409" stroke="${ink}" stroke-width="3"/><g fill="${ink}"><circle cx="89" cy="81" r="5"/><circle cx="106" cy="81" r="5"/><circle cx="123" cy="81" r="5"/></g><path d="M96 132h119M96 155h68m-43 24h91m-116 27h52" stroke="${ink}" stroke-width="11"/><rect x="244" y="140" width="176" height="148" rx="18" fill="${fill}" stroke="${ink}" stroke-width="4"/><path d="m299 193-21 21 21 21m65-42 21 21-21 21m-22-55-21 69" fill="none" stroke="${ink}" stroke-width="11"/>`,
    car: `<path d="M41 201Q49 169 109 164L162 115Q183 99 257 101L311 106L372 161Q429 167 442 197V231H41Z" fill="${fill}"/><path d="M132 161 183 116H236V161ZM249 116H301L350 161H249Z" fill="${ink}"/><path d="M64 185h40m282 0h38" stroke="white" stroke-width="8"/>${[132, 352].map((x) => `<circle cx="${x}" cy="229" r="38" fill="#171a20"/><circle cx="${x}" cy="229" r="20" fill="${paper}"/>`).join("")}`,
    fashion: `<g transform="rotate(${index % 2 ? 8 : -8} 240 160)"><path d="M125 96 192 59Q240 103 288 59L355 96 395 157 332 191 309 153V272H171V153L148 191 85 157Z" fill="${fill}"/><path d="M192 59Q240 137 288 59M171 252H309" stroke="${ink}" fill="none" stroke-width="5"/><path d="M248 136h40v36l-20 13-20-13Z" fill="${ink}"/></g>`,
    architecture: `<path d="M100 270V102L263 49V270Z" fill="${paper}"/><path d="M263 49 372 131V270H263Z" fill="${fill}"/><path d="M128 134 227 101M128 184 227 151M128 234 227 201M297 270V161L337 188V270" stroke="${ink}" stroke-width="14"/>`,
    food: `<circle cx="240" cy="160" r="120" fill="${paper}"/><circle cx="240" cy="160" r="91" fill="#e38345"/><g fill="${ink}"><circle cx="214" cy="122" r="22"/><circle cx="285" cy="168" r="26"/><circle cx="198" cy="199" r="19"/></g><path d="M180 162Q236 81 304 128Q252 199 180 162Z" fill="${accent}"/>`,
    abstract: `<g transform="rotate(${index * 25 - 20} 240 160)">${Array.from({ length: 7 }, (_, i) => `<rect x="${80 + i * 30}" y="${52 + i * 8}" width="140" height="180" rx="66" fill="${i % 2 ? paper : fill}" stroke="${ink}" stroke-width="6"/>`).join("")}</g>`,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320"><rect width="480" height="320" fill="${ink}"/><circle cx="${330 - index * 13}" cy="164" r="146" fill="${accent}" opacity=".14"/><g stroke="${accent}" opacity=".18">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 40} 0V320M0 ${i * 40}H480"/>`).join("")}</g>${shape[spec.art]}</svg>`;
}

export const interactions = `"use strict";
const one=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const ar=document.documentElement.lang==="ar";
const t=(a,e)=>ar?a:e;
// srcdoc resolves fragments against the host URL, so scroll inside the preview.
for(const link of all('a[href^="#"]')){
 link.addEventListener("click",event=>{
  const target=document.getElementById(link.getAttribute("href").slice(1));
  if(target){event.preventDefault(); target.scrollIntoView({block:"start"});}
 });
}
const cards=all("[data-product]");
const filters=one("#filters");
if(filters){
 const update=()=>{
  const q=one("#query").value.trim().toLowerCase();
  const tag=one("#category").value;
  const max=one("#price").value;
  for(const card of cards)card.hidden=!!((tag&&card.dataset.tag!==tag)||(max&&Number(card.dataset.price)>Number(max))||!card.textContent.toLowerCase().includes(q));
  one("#resultCount").textContent=t("عدد النتائج ","Matches ")+cards.filter(c=>!c.hidden).length;
 };
 filters.addEventListener("input",update);
 filters.addEventListener("change",update);
 filters.addEventListener("reset",()=>setTimeout(update,0));
 filters.addEventListener("submit",e=>e.preventDefault());
 update();
}
for(const form of all(".demo")){
 form.addEventListener("submit",e=>{
  e.preventDefault();
  one("output",form).textContent=t("تم التحقق محليًا. لم تُرسل البيانات ولم يتم تأكيد أي طلب.","Validated locally. No information was sent or reservation confirmed.");
  form.reset();
 });
 form.addEventListener("input",()=>one("output",form).textContent="");
}
for(const button of all("[data-select]"))button.addEventListener("click",()=>{
 const field=one("#choice");
 field.value=button.dataset.select;
 field.focus();
});
const dialog=one("#basket");
if(dialog){
 const counts=cards.map(()=>0);
 const key="xova:cart:"+document.title+":"+JSON.stringify(cards.map(c=>one("h3",c).textContent));
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved))counts.forEach((_,i)=>{if(Number.isInteger(saved[i])&&saved[i]>=0&&saved[i]<=99)counts[i]=saved[i]});
 }catch{ /* Sandboxed previews use memory only. */ }
 const render=()=>{
  let total=0;
  const list=one("#lines");
  list.replaceChildren();
  counts.forEach((n,i)=>{
   if(!n)return;
   const name=one("h3",cards[i]).textContent;
   const row=document.createElement("li");
   row.textContent=name+" × "+n;
   total+=n*Number(cards[i].dataset.price);
   const remove=document.createElement("button");
   remove.textContent=t("إزالة قطعة","Remove one");
   remove.addEventListener("click",()=>{counts[i]--;render()});
   row.append(remove);
   list.append(row);
  });
  const count=counts.reduce((a,b)=>a+b,0);
  one("#count").textContent=count;
  one("#total").textContent=count?total.toFixed(2)+" "+dialog.dataset.currency:t("السلة فارغة","Your cart is empty");
  try{localStorage.setItem(key,JSON.stringify(counts))}catch{}
 };
 cards.forEach((card,i)=>one("[data-add]",card).addEventListener("click",()=>{counts[i]=Math.min(counts[i]+1,99);render();dialog.showModal()}));
 one("#open").addEventListener("click",()=>dialog.showModal());
 render();
}`;

export function stylesheet(s: SiteSpec) {
  const [ink, accent, paper] = colors[s.palette];
  return `:root{--ink:${ink};--accent:${accent};--paper:${paper};--line:color-mix(in srgb,var(--ink) 19%,transparent);--radius:${s.layout === "editorial" ? "0" : "18px"};font:16px/1.65 system-ui,Arial,sans-serif;color:var(--ink);background:var(--paper)}
*{box-sizing:border-box}body,h1,h2,h3,p{margin:0}body{overflow-wrap:anywhere}img{max-width:100%;display:block;width:100%;border-radius:var(--radius)}a{color:inherit;text-decoration:none}
.wrap{width:min(1160px,91%);margin-inline:auto}header,nav,.row,footer,.actions{display:flex;align-items:center;gap:16px;flex-wrap:wrap}header,footer{padding-block:22px;justify-content:space-between;border-bottom:1px solid var(--line)}header strong{font-size:1.3rem}nav{font-size:.88rem;font-weight:600}nav a:hover{text-decoration:underline}
h1,h2,h3{line-height:1.14;text-wrap:balance}h1{font-size:clamp(2.25rem,5vw,4.6rem);letter-spacing:-.052em;margin-block:18px}h2{font-size:clamp(1.8rem,3.6vw,3rem);letter-spacing:-.04em;margin-bottom:26px}h3{font-size:1.32rem}html[dir=rtl] :is(h1,h2,h3){letter-spacing:normal;line-height:1.45}
.hero{display:grid;grid-template-columns:1fr 1fr;gap:5%;align-items:center;padding-block:clamp(40px,6vw,85px)}.hero p{font-size:1.12rem;max-width:55ch}.actions{margin-top:26px}.badge,small{display:inline-block;font-size:.8rem;font-weight:700;letter-spacing:.03em}.badge{padding:5px 12px;background:var(--accent);border-radius:99px}
.poster .hero{background:var(--ink);color:var(--paper);padding:5%;border-radius:var(--radius);margin-block:30px;grid-template-columns:1.2fr 1fr}.poster .hero .badge,.poster .hero .btn{background:var(--accent);color:var(--ink)}.poster .hero img{order:-1}
.editorial .hero{grid-template-columns:1.4fr 1fr}.editorial :is(h1,h2){font-family:Georgia,serif;font-weight:500}.editorial .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.editorial article{border-inline:0;background:none;padding-inline:0}
section:not(.hero){border-top:1px solid var(--line);padding-block:clamp(34px,5vw,76px)}section>p{max-width:68ch;margin-bottom:22px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}article,details,.demo,dialog{background:white;border:1px solid var(--line);padding:22px;border-radius:var(--radius);color:var(--ink)}article:not([hidden]){display:flex;flex-direction:column;gap:14px}article .row{margin-top:auto;justify-content:space-between}article img{aspect-ratio:3/2}article p{font-size:.96rem}summary{font-weight:700;cursor:pointer}details+details{margin-top:10px}details p{padding-top:14px}
button,.btn,input,select,textarea{font:inherit;max-width:100%;min-width:0;border-radius:10px;padding:10px 16px}button,.btn{display:inline-block;background:var(--ink);color:var(--paper);border:0;cursor:pointer;font-weight:650}button:hover,.btn:hover{opacity:.87}input,select,textarea{border:1px solid var(--line);background:var(--paper);color:var(--ink);width:100%}label{display:grid;gap:5px;font-size:.94rem;min-width:0}#filters,.demo{display:grid;gap:16px}#filters{grid-template-columns:repeat(3,minmax(0,1fr)) auto;align-items:end;margin-bottom:24px}.demo{max-width:700px}.grid:has(>article:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}.demo button{justify-self:start}output{font-weight:650}dialog{width:min(92%,510px)}dialog::backdrop{background:#0b172886}dialog li{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-block:14px}dialog ul{padding:0}dialog form{margin-top:20px}footer{border-top:1px solid var(--line);font-size:.85rem}a:focus-visible,button:focus-visible{outline:3px solid currentColor;outline-offset:4px}
@media(max-width:850px){.grid,#filters{grid-template-columns:repeat(2,minmax(0,1fr))}body .wrap .hero{grid-template-columns:minmax(0,1fr);gap:28px;padding-block:38px}.poster .hero img{order:0}.hero img{max-width:540px}nav{order:3;width:100%;gap:10px 18px}}
@media(max-width:570px){.grid,.editorial .grid,#filters,.grid:has(>article:nth-child(2):last-child){grid-template-columns:minmax(0,1fr)}article,.demo,details{padding:16px}.actions{gap:12px}h1{font-size:2.25rem}}`;
}
