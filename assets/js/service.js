async function loadService(){
  const params=new URLSearchParams(window.location.search);
  const id=params.get("id");
  const response=await fetch("data/services.json");
  if(!response.ok)throw new Error("service data unavailable");
  const services=await response.json();
  const service=services.find(item=>item.id===id);
  if(!service){
    document.title="サービスが見つかりません — WARACIA";
    document.querySelector("#serviceName").textContent="サービスが見つかりません。";
    document.querySelector("#serviceDescription").textContent="URLをご確認のうえ、ポータルからサービスを選び直してください。";
    document.querySelector("#serviceFeatures").replaceChildren();
    return;
  }
  document.title=service.name+" — WARACIA";
  document.querySelector("#serviceCode").textContent=service.code;
  document.querySelector("#serviceIcon").textContent=service.icon;
  document.querySelector("#serviceStatus").textContent=service.status;
  document.querySelector("#serviceName").textContent=service.name;
  document.querySelector("#serviceSubtitle").textContent=service.subtitle;
  document.querySelector("#serviceDescription").textContent=service.description;
  const meta=document.querySelector("#serviceMeta");
  [service.type,service.inspiration].forEach(value=>{
    const chip=document.createElement("span");
    chip.textContent=value;
    meta.append(chip);
  });
  const list=document.querySelector("#serviceFeatures");
  service.features.forEach(feature=>{
    const item=document.createElement("li");
    item.textContent=feature;
    list.append(item);
  });
}
loadService().catch(error=>{
  document.querySelector("#serviceName").textContent="サービス情報を読み込めませんでした。";
  document.querySelector("#serviceDescription").textContent="時間をおいて、もう一度アクセスしてください。";
  console.error(error);
});
