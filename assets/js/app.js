const serviceGrid=document.querySelector("#serviceGrid");
const noticeList=document.querySelector("#noticeList");
const searchInput=document.querySelector("#serviceSearch");
const emptyState=document.querySelector("#emptyState");
let services=[];
function renderServices(query=""){
 const q=query.trim().toLocaleLowerCase();
 const filtered=services.filter(s=>[s.name,s.description,s.code].join(" ").toLocaleLowerCase().includes(q));
 serviceGrid.innerHTML=filtered.map(s=>`<a class="service-card" href="${s.href}" aria-label="${s.name} — ${s.description}"><span class="service-icon">${s.icon}</span><span class="service-info"><span class="service-code">${s.code}</span><h3>${s.name}</h3><p>${s.description}</p></span><span class="service-arrow">↗</span></a>`).join("");
 emptyState.hidden=filtered.length!==0;
}
async function init(){
 try{
  const [serviceResponse,noticeResponse]=await Promise.all([fetch("data/services.json"),fetch("data/notices.json")]);
  if(!serviceResponse.ok||!noticeResponse.ok)throw new Error("データを読み込めませんでした");
  services=await serviceResponse.json();
  const notices=await noticeResponse.json();
  renderServices();
  noticeList.innerHTML=notices.map(n=>`<article class="notice"><time datetime="${n.date.replaceAll(".","-")}">${n.date}</time><span class="tag">${n.category}</span><p>${n.title}</p></article>`).join("");
 }catch(error){
  serviceGrid.innerHTML='<p class="empty-state">サービス情報を読み込めませんでした。</p>';
  noticeList.innerHTML='<p class="empty-state">お知らせを読み込めませんでした。</p>';
  console.error(error);
 }
}
searchInput.addEventListener("input",event=>renderServices(event.target.value));
const menuToggle=document.querySelector("#menuToggle");
const mainNav=document.querySelector("#mainNav");
menuToggle.addEventListener("click",()=>{
 const open=mainNav.classList.toggle("open");
 menuToggle.setAttribute("aria-expanded",String(open));
});
mainNav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{mainNav.classList.remove("open");menuToggle.setAttribute("aria-expanded","false")}));
init();