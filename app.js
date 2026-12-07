const WHATSAPP = "527121373157";
const PRODUCTS = {
  YL2802: {id:"YL2802",name:"Abrigo Animal Print YL2802",price:540},
  BREBBIA: {id:"1AK7486-1",name:"Abrigo BREBBIA 1AK7486-1",price:600},
  LF75: {id:"LF75",name:"Suéter Navideño LF75",price:250}
};
const STORAGE_KEY = "pmg_cart_v1";
let cart = [];
try { cart = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); if(!Array.isArray(cart)) cart=[]; } catch(e){ cart=[]; }
function saveCart(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch(e){} renderCart(); }
function selectedOptions(productId){
  const card = document.querySelector(`[data-product-card="${productId}"]`);
  const size = card?.querySelector("[data-size]")?.getAttribute("data-value") || "";
  const color = card?.querySelector("[data-color]")?.getAttribute("data-value") || "";
  if(!size || !color){ alert("Selecciona una talla y un color antes de continuar."); return null; }
  return {size,color};
}
function addProduct(productId){
  const product=PRODUCTS[productId]; if(!product)return;
  const options=selectedOptions(productId); if(!options)return;
  const key=[product.id,options.size,options.color].join("|");
  const found=cart.find(x=>x.key===key);
  if(found)found.qty++; else cart.push({key,id:product.id,name:product.name,price:product.price,size:options.size,color:options.color,qty:1});
  saveCart(); openCart();
}
function changeQty(key,delta){
  try { key=decodeURIComponent(key); } catch(e) {}
  const item=cart.find(x=>x.key===key); if(!item)return;
  item.qty+=delta; if(item.qty<=0)cart=cart.filter(x=>x.key!==key);
  saveCart();
}
function clearCart(){if(!cart.length)return;if(confirm("¿Seguro que quieres vaciar el carrito?")){cart=[];saveCart();}}
function renderCart(){
  const count=cart.reduce((n,x)=>n+(Number(x.qty)||0),0);
  document.querySelectorAll("[data-cart-count]").forEach(el=>{el.textContent=count;el.hidden=count===0;});
  const list=document.querySelector("#cart-items"); if(!list)return;
  const footer=document.querySelector("#cart-footer");
  if(!cart.length){list.innerHTML='<div class="empty"><div style="font-size:2.5rem">🛍️</div><b>Tu carrito está vacío</b><p>Agrega una prenda para comenzar tu pedido 💗</p></div>';footer.hidden=true;return;}
  footer.hidden=false;
  list.innerHTML=cart.map(x=>`<div class="cart-row"><div><b>${escapeHtml(x.name)}</b><small>Talla: ${escapeHtml(x.size)} · Color: ${escapeHtml(x.color)}</small><small>${money(x.price)} × ${x.qty} = ${money(x.price*x.qty)}</small></div><div class="qty"><button aria-label="Quitar uno" onclick="changeQty('${encodeURIComponent(x.key)}',-1)">−</button><b>${x.qty}</b><button aria-label="Agregar uno" onclick="changeQty('${encodeURIComponent(x.key)}',1)">+</button></div></div>`).join("");
  document.querySelector("#cart-total").textContent=money(cart.reduce((n,x)=>n+x.price*x.qty,0));
}
function money(n){return "$"+Number(n).toLocaleString("es-MX")+" MXN";}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function openCart(){document.querySelector("#cart")?.classList.add("open");const overlay=document.querySelector("#overlay");if(overlay)overlay.hidden=false;document.body.style.overflow="hidden";}
function closeCart(){document.querySelector("#cart")?.classList.remove("open");const overlay=document.querySelector("#overlay");if(overlay)overlay.hidden=true;document.body.style.overflow="";}
function wa(text){window.open("https://wa.me/"+WHATSAPP+"?text="+encodeURIComponent(text),"_blank","noopener");}
function buyNow(productId){
 const product=PRODUCTS[productId]; if(!product)return;
 const options=selectedOptions(productId);if(!options)return;
 wa("¡Hola! Me interesa comprar esta prenda de Pretty Modelo Girl:\n\n🧥 Producto: "+product.name+"\n📏 Talla: "+options.size+"\n🎨 Color: "+options.color+"\n🔢 Cantidad: 1\n💰 Precio: "+money(product.price)+"\n\n¿Está disponible? ¡Gracias!");
}
async function payWithMercadoPago(){
 if(!cart.length){alert("Tu carrito está vacío.");return;}
 const button=document.querySelector("#pay-mercadopago");
 if(button){button.disabled=true;button.textContent="Conectando con Mercado Pago…";}
 try{
   const response=await fetch("/.netlify/functions/create-preference",{
     method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({items:cart.map(x=>({id:x.id,size:x.size,color:x.color,quantity:x.qty}))})
   });
   const data=await response.json();
   if(!response.ok||!data.init_point)throw new Error(data.error||"No se pudo iniciar el pago.");
   window.location.href=data.init_point;
 }catch(error){
   alert("No pudimos iniciar el pago. " + (error.message||"Intenta de nuevo o realiza tu pedido por WhatsApp."));
   if(button){button.disabled=false;button.textContent="Pagar con tarjeta · Mercado Pago";}
 }
}
function sendCart(){
 if(!cart.length){alert("Tu carrito está vacío.");return;}
 const lines=cart.map(x=>"🧥 "+x.name+"\n📏 Talla: "+x.size+"\n🎨 Color: "+x.color+"\n🔢 Cantidad: "+x.qty+"\n💵 Precio unitario: "+money(x.price)+"\n🧾 Subtotal: "+money(x.price*x.qty));
 const total=cart.reduce((n,x)=>n+x.price*x.qty,0);
 wa("¡Hola! Quiero realizar este pedido de Pretty Modelo Girl:\n\n"+lines.join("\n\n")+"\n\n━━━━━━━━━━━━\n💰 TOTAL: "+money(total)+"\n\n¿Me confirmas disponibilidad? ¡Gracias!");
}
document.addEventListener("DOMContentLoaded",()=>{
  renderCart();
  // Selectores personalizados: evitan el menú nativo oscuro de Android/Chrome.
  document.querySelectorAll("[data-custom-select]").forEach(select=>{
    const trigger=select.querySelector(".select-trigger");
    const menu=select.querySelector(".select-menu");
    const valueLabel=select.querySelector(".select-value");
    trigger.addEventListener("click",()=>{
      const willOpen=trigger.getAttribute("aria-expanded")!=="true";
      document.querySelectorAll("[data-custom-select] .select-trigger").forEach(other=>{
        other.setAttribute("aria-expanded","false");
        const otherMenu=other.parentElement.querySelector(".select-menu");
        if(otherMenu)otherMenu.hidden=true;
      });
      trigger.setAttribute("aria-expanded",String(willOpen));
      menu.hidden=!willOpen;
    });
    menu.querySelectorAll("[data-option]").forEach(option=>{
      option.setAttribute("aria-selected","false");
      option.addEventListener("click",()=>{
        const value=option.getAttribute("data-option");
        trigger.setAttribute("data-value",value);
        valueLabel.textContent=value;
        menu.querySelectorAll("[data-option]").forEach(item=>item.setAttribute("aria-selected",String(item===option)));
        trigger.setAttribute("aria-expanded","false");
        menu.hidden=true;
      });
    });
  });
  document.addEventListener("click",e=>{
    if(!e.target.closest("[data-custom-select]")){
      document.querySelectorAll("[data-custom-select] .select-trigger").forEach(trigger=>{
        trigger.setAttribute("aria-expanded","false");
        const menu=trigger.parentElement.querySelector(".select-menu");
        if(menu)menu.hidden=true;
      });
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
      document.querySelectorAll("[data-custom-select] .select-trigger").forEach(trigger=>{
        trigger.setAttribute("aria-expanded","false");
        const menu=trigger.parentElement.querySelector(".select-menu");
        if(menu)menu.hidden=true;
      });
      closeCart();
    }
  });
});
