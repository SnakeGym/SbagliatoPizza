'use strict'
const products=[
 ['La Clásica',30000,'tienda/muzza.webp','4 pizzas de muzzarella.','Promo 1'],
 ['La Favorita',35000,'tienda/combo.webp','2 de muzzarella y 2 de fugazzeta.','Promo 2'],
 ['Armá tu box',44000,'tienda/box.webp','4 pizzas a elección. Podés repetir gustos.','Promo 3 · Hasta $8.000 menos'],
 ['Pesto y parmesano',10000,'images/pesto.jpeg','Salsa napolitana, muzzarella, pesto y parmesano.'],
 ['Fugazzeta',10000,'images/Fugazzeta.jpg','Cebolla, orégano y muzzarella.'],
 ['Jamón y morrones',12000,'tienda/jamon.webp','Salsa napolitana, muzzarella, jamón y morrones.'],
 ['Pepperoni',12000,'tienda/peperoni.webp','Salsa napolitana, muzzarella y pepperoni.'],
 ['Champignones',12000,'tienda/champi.webp','Salsa napolitana, muzzarella y champignones salteados.'],
 ['Roque, nuez y miel',12000,'tienda/roque.webp','Salsa napolitana, roquefort, nueces y miel.'],
 ['Provolone',10000,'images/provolone.svg','Pizza con queso provolone.','Nueva'],
 ['Roque, pera, nuez y miel',13000,'tienda/pera.webp','Salsa napolitana, roquefort, pera, nueces y miel.'],
 ['Panceta y champignones',13000,'tienda/panceta.webp','Salsa napolitana, muzzarella, panceta y champignones.']
].map(([name,price,img,desc,tag],id)=>({name,price,img,desc,tag,id}))
// El orden visual es independiente de los índices guardados en el carrito.
const sections=[['promos','Promos de 4 pizzas',[0,1,2]],['clasicas','Pizzas clásicas',[3,4,9]],['especiales','Pizzas especiales',[5,6,7,8]],['chef','Pizzas del chef',[10,11]]]
const flavors=['Muzzarella',...products.slice(3).map(p=>p.name)]
const promoPrice=products[2].price
const money=n=>'$'+n.toLocaleString('es-AR')
const sum=a=>a.reduce((t,n)=>t+n,0)
const $=id=>document.getElementById(id)
const key='sbagliato:tienda:1'
let qty=products.map(()=>0),boxes=[]
const checkout={name:'',mode:'Retiro',address:'',payment:'',notes:''}
const complete=box=>box.length===4&&box.every(f=>flavors.includes(f))
try{
 const saved=JSON.parse(localStorage.getItem(key))
 if(saved&&saved.qty.length===products.length&&saved.qty.every(n=>Number.isSafeInteger(n)&&n>=0)&&
 saved.boxes.length===saved.qty[2]&&saved.boxes.every(b=>Array.isArray(b)&&(!b.length||complete(b)))){
  qty=saved.qty;boxes=saved.boxes
 }
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify({qty,boxes}))}catch{}}

// Solo eventos de la tienda, nunca los datos de entrega.
window.dataLayer=window.dataLayer||[]
// Activar solo con la propiedad de Sbagliato y el consentimiento correspondiente.
const measurementId=''
if (/^G-[A-Z0-9]+$/.test(measurementId)) {
 const tag=document.createElement('script')
 tag.src='https://www.googletagmanager.com/gtag/js?id='+measurementId
 tag.async=true
 window.gtag=function(){window.dataLayer.push(arguments)}
 window.gtag('js',new Date())
 window.gtag('config',measurementId,{allow_google_signals:false})
 document.head.append(tag)
}
function track(event,params={}){
 if(window.gtag){window.gtag('event',event,params);return}
 window.dataLayer.push({event,...params})
}
const fromInstagram=/instagram/i.test(document.referrer)||/^(ig|instagram)$/i.test(new URLSearchParams(location.search).get('utm_source'))
track('store_visit',{source:fromInstagram?'instagram':'direct_or_other'})
document.querySelector('video').addEventListener('play',()=>track('play_oven_video'),{once:true})
function label(i){return (i<3?'Promo '+(i+1)+' · ':'')+products[i].name}
function valueOfBox(group){
 if(!complete(group))return 0
 const ids=group.map(f=>flavors.indexOf(f))
 if(ids.every(id=>id===0))return 30000
 if(ids.filter(id=>id===0).length===2&&ids.filter(id=>id===2).length===2)return 35000
 if(ids.includes(0))return 0
 return sum(ids.map(id=>products[id+2].price))
}
// Solo se agrupan las pizzas sueltas cuando las cuatro juntas cuestan más.
function bill(){
 const units=products.slice(3).flatMap(p=>Array(qty[p.id]).fill(p)).sort((a,b)=>b.price-a.price)
 const groups=[]
 let discount=0
 while(units.length>=4){
  const diff=sum(units.slice(0,4).map(p=>p.price))-promoPrice
  if(diff<=0)break
  discount+=diff
  groups.push(units.splice(0,4))
 }
 const extra=sum(boxes.map(b=>Math.max(0,valueOfBox(b)-promoPrice)))
 const total=sum(products.map(p=>p.price*qty[p.id]))-discount
 const count=sum(qty)+3*sum(qty.slice(0,3))
 return {total,count,discount,extra,groups,units}
}
function step(i){
 return '<div class="step"><button data-dec="'+i+'" aria-label="Restar '+label(i)+'">−</button><b data-number="'+i+'">0</b><button data-inc="'+i+'" aria-label="Sumar '+label(i)+'">+</button></div>'
}
function card(p){
 const {id:i,name,price,desc,tag,img}=p
 return '<article class="card"><button class="pic" data-photo="'+i+'" aria-label="Ampliar foto de '+name+'"><img loading="lazy" src="'+img+'" alt="'+name+'">'+
 (i===1?'<img loading="lazy" src="'+products[4].img+'" alt="Fugazzeta">':'')+
 (tag?'<span class="tag '+(i===2||i===9?'red':'')+'">'+tag+'</span>':'')+'</button>'+
 '<div class="info"><h3>'+name+'</h3><p>'+desc+'</p><div class="row"><b class="price">'+money(price)+(i<3?'<small>'+money(price/4)+' por pizza</small>':'')+'</b>'+step(i)+'</div>'+
 (i===2?'<button id="choose" class="pill" hidden></button>':'')+'</div></article>'
}
$('menu').innerHTML=sections.map(([id,title,ids])=>'<section id="'+id+'"><h2>'+title+'</h2><div class="grid">'+ids.map(i=>card(products[i])).join('')+'</div></section>').join('')
const modal=$('modal'),content=$('content')
function show(title,html){
 $('title').textContent=title
 content.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function render(){
 save()
 const {total,count}=bill()
 $('count').textContent=count
 $('floating').hidden=count===0
 $('floating').innerHTML='<span>'+count+(count===1?' pizza':' pizzas')+' · '+money(total)+'</span><span>Ver pedido →</span>'
 document.querySelectorAll('[data-number]').forEach(el=>{
  const n=qty[el.dataset.number]
  el.textContent=n
  el.previousElementSibling.disabled=!n
 })
 $('choose').hidden=!qty[2]
 $('choose').textContent=boxes.every(complete)?'Editar gustos':'Elegir '+qty[2]*4+' gustos'
}
function change(i,by){
 if(by<0&&!qty[i])return
 qty[i]+=by
 if(i===2)by>0?boxes.push([]):boxes.pop()
 render()
 track(by>0?'add_to_cart':'remove_from_cart',{item_name:label(i),value:products[i].price,currency:'ARS'})
 if(modal.open)cart()
}
function choose(returnCart=false,start=-1,seed=null){
 const draft=boxes.map(b=>b.slice())
 if(seed)draft.push(seed)
 let page=start>=0?start:Math.max(0,draft.findIndex(b=>!complete(b)))
 function screen(){
  show('Promo 3 · '+(page+1)+' de '+draft.length,
   '<p>Elegí los cuatro gustos de esta promo. Podés repetirlos.</p><form id="pick">'+
   Array.from({length:4},(_,i)=>'<label>Pizza '+(page*4+i+1)+'<select required><option value="">Elegí un gusto</option>'+flavors.map(f=>'<option '+(draft[page][i]===f?'selected':'')+'>'+f+'</option>').join('')+'</select></label>').join('')+
   '<div id="saving" class="notice" hidden></div><div class="row">'+(page?'<button type="button" id="back" class="action">Anterior</button>':'')+'<button class="pill">'+(page===draft.length-1?'Guardar gustos':'Siguiente promo →')+'</button></div></form>')
  const read=()=>Array.from(content.querySelectorAll('select'),s=>s.value)
  function report(){
   draft[page]=read()
   const v=valueOfBox(draft[page]),diff=v-promoPrice
   $('saving').hidden=!v||!diff
   $('saving').textContent=diff>0?'Ahorrás '+money(diff)+' con esta promo.':(diff<0?'Por separado o con otra promo te sale '+money(v)+'. Al guardar aplicamos el precio menor.':'')
  }
  $('pick').onchange=report
  report()
  if(page)$('back').onclick=()=>{page--;screen()}
  $('pick').onsubmit=e=>{
   e.preventDefault();report()
   if(!complete(draft[page]))return
   if(page<draft.length-1){page++;screen();return}
   const pending=draft.findIndex(b=>!complete(b))
   if(pending>=0){page=pending;screen();return}
   if(seed)seed.forEach(f=>qty[flavors.indexOf(f)+2]--)
   boxes=[]
   for(const group of draft){
    const v=valueOfBox(group)
    if(v===30000)qty[0]++
    else if(v===35000)qty[1]++
    else if(v&&v<promoPrice)group.forEach(f=>qty[flavors.indexOf(f)+2]++)
    else boxes.push(group)
   }
   qty[2]=boxes.length
   track('select_flavors',{promos:draft.length})
   render()
   if(returnCart||boxes.length!==draft.length)cart();else modal.close()
  }
 }
 screen()
}
function item(p){
 const i=p.id
 return '<div class="item"><div class="row"><img src="'+p.img+'" alt=""><div class="name"><b>'+label(i)+'</b><small>'+money(qty[i]*p.price)+'</small></div>'+step(i)+'</div>'+
 (i===2?boxes.map((b,n)=>'<div class="item"><b>Box '+(n+1)+'</b> · '+(complete(b)?b.join(' + '):'Faltan los gustos')+'<br><button class="action" data-edit="'+n+'">'+(complete(b)?'Editar':'Elegir')+' gustos</button><button class="action" data-remove="'+n+'">Quitar box</button></div>').join(''):'')+'</div>'
}
function suggestion(units){
 if(units.length!==3)return ''
 const diff=sum(units.map(p=>p.price))+13000-promoPrice
 if(diff<=0)return ''
 return '<div class="notice">Sumá una pizza del chef y ahorrá '+money(diff)+' frente al precio por separado.<button class="action" id="upsell">Completá tu box de 4 →</button></div>'
}
function cart(){
 const {total,count,extra,discount,units,groups}=bill()
 if(!count){show('Tu pedido','<p>Tu pedido está vacío.</p><button class="pill" id="browse">Ver promociones</button>');$('browse').onclick=()=>{modal.close();location.hash='promos'};return}
 show('Tu pedido',products.filter(p=>qty[p.id]).map(item).join('')+
 (discount?'<div class="notice">Promo 3 automática × '+groups.length+' · −'+money(discount)+'</div>':'')+
 (extra?'<div class="notice">Ahorrás '+money(extra)+' en tus boxes frente a las pizzas sueltas.</div>':'')+
 suggestion(units)+'<div class="row total"><b>'+count+(count===1?' pizza':' pizzas')+'</b><b>'+money(total)+'</b></div>'+
 '<button id="more" class="action">Seguir eligiendo</button><hr><form id="checkout">'+
 '<label>Nombre<input name="name" autocomplete="given-name" maxlength="70" required pattern=".*\\S.*"></label>'+
 '<label>Entrega<select name="mode"><option>Retiro</option><option>Envío</option></select></label>'+
 '<p id="delivery"></p><label id="address">Dirección y barrio<input name="address" maxlength="170" autocomplete="street-address" pattern=".*\\S.*"></label>'+
 '<label>Medio de pago<select name="payment" required><option value="" disabled>Elegí cómo pagar</option><option>Efectivo</option><option>Transferencia</option></select></label>'+
 '<label>Comentarios<textarea name="notes" rows="2" maxlength="400" placeholder="Horario, piso o aclaraciones"></textarea></label>'+
 '<button class="pill full">Enviar pedido por WhatsApp ↗</button></form><small>El pedido se confirma al coordinar con Sbagliato. El total incluye solo las pizzas.</small>')
 const form=$('checkout')
 for(const k of Object.keys(checkout))form.elements.namedItem(k).value=checkout[k]
 function sync(){
  for(const k of Object.keys(checkout))checkout[k]=form.elements.namedItem(k).value
  const ship=checkout.mode==='Envío'
  $('address').hidden=!ship
  form.elements.namedItem('address').required=ship
  $('delivery').textContent=ship?'Envío gratis en Villa Urquiza y alrededores. Otras zonas a confirmar.':'Retirá en La Pampa 4836, Villa Urquiza. Coordinamos el horario.'
 }
 sync();form.oninput=sync;form.onchange=sync
 $('more').onclick=()=>modal.close()
 if($('upsell'))$('upsell').onclick=()=>choose(true,boxes.length,units.map(p=>p.name))
 form.onsubmit=e=>{e.preventDefault();sync();send()}
 render()
}
function message(){
 const {total,groups,units,discount}=bill()
 const lines=['¡Hola, Sbagliato! Quiero pedir:',...products.slice(0,2).filter(p=>qty[p.id]).map(p=>qty[p.id]+' × '+label(p.id))]
 const combos=boxes.concat(groups.map(g=>g.map(p=>p.name)))
 combos.forEach((b,i)=>lines.push('Promo 3 · Box '+(i+1)+' — '+b.join(' + ')))
 for(const p of new Set(units))lines.push(units.filter(x=>x===p).length+' × '+p.name)
 if(discount)lines.push('Descuento automático aplicado: '+money(discount))
 lines.push('Total pizzas: '+money(total),'Nombre: '+checkout.name.trim(),checkout.mode==='Envío'?'Envío a '+checkout.address.trim():'Retiro en La Pampa 4836','Pago: '+checkout.payment)
 if(checkout.notes.trim())lines.push(checkout.notes.trim())
 return lines.join('\n')
}
function send(){
 if(!boxes.every(complete))return choose(true)
 if(!bill().count)return
 track('whatsapp_checkout',{value:bill().total,currency:'ARS',shipping:checkout.mode})
 window.open('https://wa.me/5491172044728?text='+encodeURIComponent(message()),'_blank','noopener')
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 const d=btn.dataset
 if('inc' in d)change(+d.inc,1)
 if('dec' in d)change(+d.dec,-1)
 if('cart' in d){
  track('view_cart',{value:bill().total,currency:'ARS'})
  if(!boxes.every(complete))choose(true);else cart()
 }
 if('edit' in d)choose(true,+d.edit)
 if('remove' in d){boxes.splice(+d.remove,1);qty[2]--;render();cart()}
 if('photo' in d){
  const p=products[d.photo]
  track('view_item',{item_name:label(p.id)})
  show(label(p.id),'<img src="'+p.img+'" alt="'+p.name+'"><p>'+p.desc+'</p><button class="pill full" id="add">'+(p.id===2?"Sumar una promo":"Sumar al pedido")+" · "+money(p.price)+'</button>')
  $('add').onclick=()=>{modal.close();change(p.id,1);if(p.id===2)document.getElementById('promos').scrollIntoView()}
 }
})
$('choose').onclick=()=>choose()
$('close').onclick=()=>modal.close()
modal.onclick=e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
}
document.querySelector('a[href="#envios"]').onclick=()=>$('envios').open=true
const tabs=[...document.querySelectorAll('.tabs a')]
function highlight(){
 let visible=0
 sections.forEach(([id],i)=>{if($(id).getBoundingClientRect().top<125)visible=i})
 tabs.forEach((a,i)=>a.classList.toggle('active',i===visible))
}
window.addEventListener('scroll',highlight,{passive:true})
highlight();render()
