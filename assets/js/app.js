const serviceGrid=document.querySelector("#serviceGrid");
const noticeList=document.querySelector("#noticeList");
const searchInput=document.querySelector("#serviceSearch");
const emptyState=document.querySelector("#emptyState");
let services=[];

function renderServices(query=""){
  const q=query.trim().toLocaleLowerCase();
  const filtered=services.filter(service=>
    [service.name,service.description,service.code,service.type,service.inspiration]
      .join(" ").toLocaleLowerCase().includes(q)
  );
  serviceGrid.innerHTML="";
  filtered.forEach(service=>{
    const link=document.createElement("a");
    link.className="service-card";
    link.href=service.href;
    link.setAttribute("aria-label",service.name+" — "+service.description);

    const icon=document.createElement("span");
    icon.className="service-icon";
    icon.textContent=service.icon;

    const info=document.createElement("span");
    info.className="service-info";
    const code=document.createElement("span");
    code.className="service-code";
    code.textContent=service.code;
    const name=document.createElement("h3");
    name.textContent=service.name;
    const description=document.createElement("p");
    description.textContent=service.description;
    info.append(code,name,description);

    const meta=document.createElement("span");
    meta.className="service-meta";
    const status=document.createElement("span");
    status.className="service-status";
    status.textContent=service.status;
    const arrow=document.createElement("span");
    arrow.className="service-arrow";
    arrow.textContent="↗";
    meta.append(status,arrow);
    link.append(icon,info,meta);
    serviceGrid.append(link);
  });
  emptyState.hidden=filtered.length!==0;
}

async function init(){
  try{
    const [serviceResponse,noticeResponse]=await Promise.all([
      fetch("data/services.json"),
      fetch("data/notices.json")
    ]);
    if(!serviceResponse.ok||!noticeResponse.ok)throw new Error("データを読み込めませんでした");
    services=await serviceResponse.json();
    const notices=await noticeResponse.json();
    renderServices();
    noticeList.replaceChildren();
    notices.forEach(item=>{
      const article=document.createElement("article");
      article.className="notice";
      const time=document.createElement("time");
      time.dateTime=item.date.replaceAll(".","-");
      time.textContent=item.date;
      const tag=document.createElement("span");
      tag.className="tag";
      tag.textContent=item.category;
      const title=document.createElement("p");
      title.textContent=item.title;
      article.append(time,tag,title);
      noticeList.append(article);
    });
  }catch(error){
    serviceGrid.textContent="サービス情報を読み込めませんでした。";
    noticeList.textContent="お知らせを読み込めませんでした。";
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
mainNav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded","false");
}));
init();
