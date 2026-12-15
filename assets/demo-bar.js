/* Ctrl demo bar: a thin strip on top of every demo page. Hidden when the demo runs inside the gallery frame. */
(()=>{
if(window.self!==window.top)return;
const s=document.currentScript,name=s.dataset.name||document.title;
const T={ka:{all:'ყველა დემო',demo:'სადემონსტრაციო მონაცემები',cta:'ასეთი, თქვენი ციფრებით',msg:n=>`გამარჯობა! ვნახე დემო „${n}“. მაინტერესებს მსგავსი დეშბორდი ჩემი მონაცემებით.`},
 en:{all:'All demos',demo:'Demo data',cta:'Get this on your numbers',msg:n=>`Hello! I saw the "${n}" demo and I'd like a dashboard like it on my own data.`}};
const b=document.createElement('div');b.id='ctrl-bar';
b.innerHTML=`<style>#ctrl-bar{position:relative;z-index:100;display:flex;align-items:center;gap:14px;min-height:42px;padding:0 14px;background:#15161A;color:#F4F2ED;font:500 13px/1.2 NSG,SG,"Noto Sans Georgian","Segoe UI",system-ui,sans-serif;border-bottom:1px solid #2c2e35}
#ctrl-bar a{color:inherit;text-decoration:none}
#ctrl-bar .cb-logo{display:flex;align-items:center;gap:8px;font-weight:700;font-family:SG,NSG,system-ui,sans-serif}
#ctrl-bar .cb-logo i{width:24px;height:24px;border-radius:6px;background:#2B2E36;box-shadow:0 3px 0 #08090B;display:grid;place-items:center}
#ctrl-bar .cb-note{color:#9a9da8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ctrl-bar .cb-r{margin-left:auto;display:flex;gap:14px;align-items:center}
#ctrl-bar .cb-all{color:#c9cbd2;text-decoration:underline!important;text-decoration-color:#4a4d57!important;text-underline-offset:4px;white-space:nowrap}
#ctrl-bar .cb-cta{background:#3ED6A6;color:#08090B;font-weight:700;padding:6px 12px;border-radius:8px;box-shadow:0 3px 0 #1f8a69;white-space:nowrap}
@media(max-width:640px){#ctrl-bar .cb-note{display:none}#ctrl-bar .cb-all{display:none}}
@media print{#ctrl-bar{display:none}}</style>
<a class="cb-logo" href="../../"><i><svg width="13" height="8" viewBox="0 0 40 24"><path d="M4 20 L20 4 L36 20" stroke="#3ED6A6" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></i>Ctrl</a>
<span class="cb-note"></span><span class="cb-r"><a class="cb-all" href="../"></a><a class="cb-cta" target="_blank" rel="noopener"></a></span>`;
const paint=()=>{const l=(document.documentElement.lang||'ka').slice(0,2)==='en'?'en':'ka',t=T[l];
 b.querySelector('.cb-note').textContent=t.demo+' · '+name;b.querySelector('.cb-all').textContent='← '+t.all;
 const c=b.querySelector('.cb-cta');c.textContent=t.cta;c.href='https://m.me/61594882449936?text='+encodeURIComponent(t.msg(name))};
const put=()=>{document.body.prepend(b);paint();new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})};
document.body?put():addEventListener('DOMContentLoaded',put);
})();
