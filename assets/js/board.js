(() => {
  const $ = (selector) => document.querySelector(selector);
  const config = window.WARACIA_SUPABASE_CONFIG || {};
  const configured = config.url && config.anonKey && !config.url.includes("YOUR_") && !config.anonKey.includes("YOUR_");
  const boards = [
    {id:"continent-chat",name:"大陸雑談板",badge:"日常・全般",description:"天気、食糧事情、街道の噂から深夜の雑談まで。"},
    {id:"academy-life",name:"学院生活板",badge:"ヴランシュ学院等",description:"課題、魔導陣実技、寮生活、教授の癖、食堂の話。"},
    {id:"myth-history",name:"神話・歴史板",badge:"伝承・考察",description:"創世神話、死神や悪魔の伝承、古文書解釈。"},
    {id:"politics-diplomacy",name:"政治・外交板",badge:"皇室・国家",description:"各国政策、式典、外交動向について語る板。"},
    {id:"medicine-research",name:"医療・研究板",badge:"医学・魔導工学",description:"二十五年の寿命、リヴァイバー研究、魔導工学。"},
    {id:"creation-arts",name:"創作・芸術板",badge:"音楽・絵・文芸",description:"魔導ボカロ、絵画、小説、音楽、創作相談。"},
    {id:"love-counsel",name:"恋愛相談板",badge:"人間模様",description:"片想い、すれ違い、限られた時間の中の想い。"},
    {id:"mystery-sorcery",name:"怪異・魔術板",badge:"未確認・術式",description:"怪異の目撃談、不安定な回路、術式の注意喚起。"},
    {id:"waracia-ops",name:"WARACIA運営板",badge:"回線・仕様",description:"通信遅延、Wphonの不具合、運営への質問。"}
  ];
  let client = null, selectedBoard = "all", currentThread = null, threads = [], offset = 0;
  const PAGE_SIZE = 30;
  let refreshChannel = null;
  const setMessage = (message, warning = false) => {
    const el = $("#global-message"); el.textContent = message; el.className = warning ? "notice warning" : "notice"; el.hidden = false;
  };
  const clearMessage = () => { $("#global-message").hidden = true; };
  const safeDate = (value) => value ? new Date(value).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) : "";
  const el = (tag, cls, text) => { const node=document.createElement(tag); if(cls) node.className=cls; if(text!==undefined) node.textContent=text; return node; };

  function renderBoards(){
    const grid=$("#board-grid"); grid.replaceChildren();
    const all={id:"all",name:"すべての板",badge:"総合",description:"大陸全土のスレッドを横断して表示します。"};
    [all,...boards].forEach(board=>{
      const button=el("button","board-card"+(selectedBoard===board.id?" active":""));
      button.type="button";
      button.append(el("strong","",board.name),el("small","",board.badge),el("p","",board.description));
      button.addEventListener("click",()=>{selectedBoard=board.id;$("#list-title").textContent=board.name==="すべての板"?"すべてのスレッド":board.name;renderBoards();loadThreads(true);});
      grid.append(button);
    });
    $("#board-count").textContent=String(boards.length).padStart(2,"0");
    $("#new-board-id").replaceChildren(...boards.map(board=>{const o=document.createElement("option");o.value=board.id;o.textContent=board.name;return o;}));
  }

  function renderThreadRows(items, append=false){
    const container=$("#thread-list"); if(!append) container.replaceChildren();
    if(!items.length && !append){container.append(el("p","empty","まだスレッドがありません。最初のスレッドを立ててみましょう。"));return;}
    items.forEach(thread=>{
      const row=el("article","thread-row"),main=el("div","thread-main"),tags=el("div","thread-tags");
      tags.append(el("span","tag",thread.boards?.name||boards.find(b=>b.id===thread.board_id)?.name||"掲示板"),el("span","tag",safeDate(thread.updated_at)));
      const title=el("button","thread-title",thread.title);title.type="button";title.addEventListener("click",()=>openThread(thread.id));
      main.append(tags,title,el("p","thread-summary",thread.summary||""));
      const metrics=el("div","thread-metrics");metrics.append(el("b","",String(thread.reply_count||0)+" レス"),el("span","",thread.is_locked?"閲覧のみ":"進行中"));
      row.append(main,metrics);container.append(row);
    });
  }

  async function loadThreads(reset=false){
    if(!client)return;
    if(reset){offset=0;threads=[];$("#thread-list").replaceChildren(el("p","empty","読み込み中……"));}
    const q=$("#search-input").value.trim();
    const sort=$("#sort-select").value;
    let query=client.from("threads").select("id,board_id,title,summary,reply_count,created_at,updated_at,is_locked,boards(name)").eq("is_deleted",false);
    if(selectedBoard!=="all")query=query.eq("board_id",selectedBoard);
    if(q)query=query.or("title.ilike.%"+q.replace(/[%_,]/g," ")+"%,summary.ilike.%"+q.replace(/[%_,]/g," ")+"%");
    if(sort==="popular")query=query.order("reply_count",{ascending:false});
    else if(sort==="created")query=query.order("created_at",{ascending:false});
    else query=query.order("updated_at",{ascending:false});
    const {data,error}=await query.range(offset,offset+PAGE_SIZE-1);
    if(error){setMessage("スレッドを読み込めませんでした："+error.message,true);return;}
    threads=reset?data:[...threads,...data];renderThreadRows(data,!reset);
    $("#thread-total").textContent=String(threads.length);
    $("#load-more").hidden=data.length<PAGE_SIZE;
    offset+=data.length;
  }

  async function openThread(id){
    const {data:thread,error}=await client.from("threads").select("*,boards(name)").eq("id",id).eq("is_deleted",false).single();
    if(error){setMessage("スレッドを開けませんでした："+error.message,true);return;}
    currentThread=thread;
    const {data:posts,error:postError}=await client.from("posts").select("id,post_number,author_daily_id,body,created_at").eq("thread_id",id).eq("is_deleted",false).order("post_number",{ascending:true}).limit(200);
    if(postError){setMessage("返信を読み込めませんでした："+postError.message,true);return;}
    $("#thread-list-section").hidden=true;$("#thread-view").hidden=false;
    $("#thread-board-label").textContent=thread.boards?.name||"掲示板";
    $("#thread-id").textContent="THREAD / "+thread.id.slice(0,8).toUpperCase();
    $("#thread-created").textContent="開設 "+safeDate(thread.created_at);
    $("#thread-replies").textContent="全 "+thread.reply_count+" レス";
    $("#thread-title").textContent=thread.title;$("#thread-summary").textContent=thread.summary||"";
    $("#report-thread").onclick=()=>reportContent("thread",thread.id);
    const list=$("#post-list");list.replaceChildren();
    posts.forEach(post=>{
      const card=el("article","post"),head=el("div","post-head");
      head.append(el("span","",String(post.post_number)+"　名無しの大陸民　"+post.author_daily_id),el("time","",safeDate(post.created_at)));
      card.append(head,el("p","post-body",post.body));
      const report=el("button","text-button","このレスを通報");report.type="button";report.addEventListener("click",()=>reportContent("post",post.id));card.append(report);list.append(card);
    });
    history.replaceState(null,"","?thread="+encodeURIComponent(id));
    window.scrollTo({top:0,behavior:"smooth"});
    $("#reply-form").querySelector("button").disabled=thread.is_locked;
    $("#reply-body").disabled=thread.is_locked;
    if(thread.is_locked)$("#reply-body").placeholder="このスレッドはロックされています。";
  }

  async function reportContent(type,id){
    if(!client)return;
    const reason=window.prompt("通報理由を入力してください（3〜1000文字）。個人情報の記載は避けてください。");
    if(reason===null)return;
    if(reason.trim().length<3||reason.trim().length>1000){setMessage("通報理由は3〜1000文字で入力してください。",true);return;}
    const {error}=await client.rpc("report_content",{p_target_type:type,p_target_id:id,p_reason:reason.trim()});
    if(error){setMessage("通報を送信できませんでした："+error.message,true);return;}
    setMessage("通報を受け付けました。財団の確認対象として記録されました。");
  }

  function backToList(){
    currentThread=null;$("#thread-view").hidden=true;$("#thread-list-section").hidden=false;
    const url=new URL(location.href);url.searchParams.delete("thread");history.replaceState(null,"",url.pathname+url.search);
  }

  async function start(){
    renderBoards();
    if(!configured || !window.supabase?.createClient){$("#setup-warning").hidden=false;$("#thread-list").replaceChildren(el("p","empty","バックエンド接続設定後にスレッドが表示されます。"));return;}
    $("#setup-warning").hidden=true;
    client=window.supabase.createClient(config.url,config.anonKey);
    const {data:sessionData}=await client.auth.getSession();
    if(!sessionData.session){const {error}=await client.auth.signInAnonymously();if(error){setMessage("匿名セッションを開始できません："+error.message,true);return;}}
    const {data:idData,error:idError}=await client.rpc("get_daily_id");
    if(!idError)$("#daily-id").textContent=idData;else $("#daily-id").textContent="匿名接続";
    $("#connection-status").textContent="接続安定";
    $("#setup-warning").hidden=true;
    await loadThreads(true);
    if(client.channel){
      refreshChannel=client.channel("waracia-board-updates").on("postgres_changes",{event:"*",schema:"public",table:"threads"},()=>loadThreads(true)).on("postgres_changes",{event:"INSERT",schema:"public",table:"posts"},()=>{if(currentThread)openThread(currentThread.id);else loadThreads(true);}).subscribe();
    }
    const requested=new URLSearchParams(location.search).get("thread");if(requested)await openThread(requested);
  }

  $("#new-thread-open").addEventListener("click",()=>$("#new-thread-modal").hidden=false);
  $("#new-thread-close").addEventListener("click",()=>$("#new-thread-modal").hidden=true);
  $("#new-thread-cancel").addEventListener("click",()=>$("#new-thread-modal").hidden=true);
  $("#back-to-list").addEventListener("click",backToList);
  $("#load-more").addEventListener("click",()=>loadThreads(false));
  $("#sort-select").addEventListener("change",()=>loadThreads(true));
  let searchTimer;$("#search-input").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadThreads(true),250);});
  $("#reply-body").addEventListener("input",e=>$("#reply-length").textContent=e.target.value.length+" / 5000");

  $("#new-thread-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!client)return;
    const button=e.submitter;button.disabled=true;
    const {data,error}=await client.rpc("create_thread",{p_board_id:$("#new-board-id").value,p_title:$("#new-thread-title-input").value.trim(),p_body:$("#new-thread-body").value.trim()});
    button.disabled=false;
    if(error){setMessage("スレッドを作成できませんでした："+error.message,true);return;}
    $("#new-thread-modal").hidden=true;e.target.reset();clearMessage();await loadThreads(true);await openThread(data);
  });

  $("#reply-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!client||!currentThread)return;
    const button=e.submitter;button.disabled=true;
    const {error}=await client.rpc("create_reply",{p_thread_id:currentThread.id,p_body:$("#reply-body").value.trim()});
    button.disabled=false;
    if(error){setMessage("返信できませんでした："+error.message,true);return;}
    $("#reply-body").value="";$("#reply-length").textContent="0 / 5000";
    const {data:npcData,error:npcError}=await client.functions.invoke("waracia-npc-reply",{body:{thread_id:currentThread.id}});
    if(npcError){setMessage("人間の返信は保存されました。AI住民の応答はまだ接続できていません："+npcError.message,true);}
    else if(npcData?.replied){setMessage("ユエンが返信しました。");}
    else {clearMessage();}
    await openThread(currentThread.id);
  });

  start().catch(error=>{console.error(error);setMessage("初期化に失敗しました："+error.message,true);});
})();