
(()=>{"use strict";
const $=id=>document.getElementById(id);
const client=supabase.createClient("https://eovntwuvjzvnztyxzwer.supabase.co","sb_publishable_XMxCvN3wguCsjUY-6GrR2g_HidFJtoc");
let current=null;
 // 원장님·행정팀용 조회 전용 관리자 계정(로그인 아이디). 관리자 페이지의 조회 메뉴만 보입니다.
 const VIEWER_IDS=["pamusgr"],VIEWER_PANES=["view","session","windows","classes","reset","password"];
 // 조회 전용 계정 전용 색상(짙은 남색). 선생님에게는 이 색상(또는 아주 비슷한 색)을 부여할 수 없습니다.
 const VIEWER_COLOR="#1f2d6b";
 const isReservedColor=hex=>{if(!/^#[0-9a-fA-F]{6}$/.test(hex||""))return false;const a=parseInt(hex.slice(1),16),b=parseInt(VIEWER_COLOR.slice(1),16);const d=[16,8,0].map(k=>((a>>k)&255)-((b>>k)&255));return Math.hypot(...d)<48};
 let viewerOnly=false;
 const isViewerName=name=>VIEWER_IDS.includes(String(name||"").trim().toLowerCase());
 function applyViewerMode(){document.querySelectorAll("[data-pane]").forEach(b=>{b.hidden=viewerOnly&&!VIEWER_PANES.includes(b.dataset.pane)});const form=$("windowForm");if(form)form.hidden=viewerOnly;const hint=document.querySelector("#windowsPane > .hint");if(hint)hint.textContent=viewerOnly?"등록된 수업 기간을 조회할 수 있습니다. 기간 등록·수정·삭제는 관리자만 할 수 있습니다.":"모든 반에 적용할 공통 시작일과 마지막 날짜를 직접 지정하세요. 선생님은 날짜를 변경할 수 없습니다.";const classHint=document.querySelector("#classesPane > .hint");if(classHint)classHint.textContent=viewerOnly?"선생님별 담당 반을 조회할 수 있습니다. 반 추가·제외는 관리자만 할 수 있습니다.":"선생님별 반을 추가하거나 담당 목록에서 제외할 수 있습니다. 기존에 저장한 시간표는 삭제되지 않습니다."}
 function openViewerAdmin(state=null){show("schedulePanel",false);show("historyPanel",false);show("passwordArea",false);show("adminPanel",true);document.querySelector('[data-pane="view"]')?.click();const t=state?.viewTeacher;if(t&&Array.from($("viewTeacher").options).some(o=>o.value===t)){$("viewTeacher").value=t;$("viewTeacher").dispatchEvent(new Event("change"))}}
 const pageKey="academy-scheduler-page-v1";
 function readPage(){try{return JSON.parse(sessionStorage.getItem(pageKey)||"null")}catch{return null}}
 function savePage(section,extra={}){if(!current||current.must_change_password)return;const old=readPage();const base=old?.userId===current.user_id?old:{};sessionStorage.setItem(pageKey,JSON.stringify({...base,userId:current.user_id,section,...extra}))}
 function clearPage(){sessionStorage.removeItem(pageKey)}
 async function restorePage(){const state=readPage();if(!state||state.userId!==current?.user_id||current.must_change_password)return;
  if(state.section==="history"){await openHistory(state);return}
  if(state.section==="admin"&&current.role==="admin"){$("adminTab").click();document.querySelector('[data-pane="'+(state.pane||"add")+'"]')?.click();if(state.pane==="view"&&state.viewTeacher&&Array.from($("viewTeacher").options).some(o=>o.value===state.viewTeacher)){$("viewTeacher").value=state.viewTeacher;$("viewTeacher").dispatchEvent(new Event("change"))}return}
  if(state.section==="password")$("passwordTab").click();
 }
function setTeacherTheme(hex){if(!/^#[0-9a-fA-F]{6}$/.test(hex||""))hex="#27538d";const n=parseInt(hex.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;const pale=`rgb(${Math.round(r*.10+255*.90)},${Math.round(g*.10+255*.90)},${Math.round(b*.10+255*.90)})`;document.documentElement.style.setProperty("--teacher-color",hex);document.documentElement.style.setProperty("--teacher-pale",pale);{const L=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)},lum=.2126*L(r)+.7152*L(g)+.0722*L(b);document.documentElement.style.setProperty("--teacher-on-color",1.05/(lum+.05)>=(lum+.05)/.072?"#fff":"#1b2a44")}const frame=$("scheduleFrame");if(frame)frame.src="./?theme="+encodeURIComponent(hex)+"&style=v121"}
async function sendScheduleWindows(){
 const frame=$("scheduleFrame");if(!frame||!current)return;
 const {data,error}=await client.from("academy_schedule_windows").select("id,label,start_date,end_date,holidays,holiday_names,special_days,special_day_exceptions").order("start_date",{ascending:false});
 if(!error&&frame.contentWindow)frame.contentWindow.postMessage({type:"academy-windows",windows:data||[]},location.origin);
}
$("scheduleFrame").addEventListener("load",()=>{if(current)sendScheduleWindows()});
function msg(id,text){$(id).textContent=text||""}
function show(id,visible){$(id).classList.toggle("hidden",!visible);if(id==="historyPanel"){const button=$("historyButton");button.textContent=visible?(viewerOnly?"관리자 페이지로 돌아가기":"현재 시간표로 돌아가기"):"지난 스케줄표 조회";button.setAttribute("aria-pressed",String(!!visible))}}
async function load(){
 const {data:{user}}=await client.auth.getUser();
 if(!user){viewerOnly=false;applyViewerMode();clearPage();setTeacherTheme("#27538d");show("teacherLogout",false);show("historyButton",false);show("historyPanel",false);current=null;show("loginPanel",true);show("accountPanel",false);show("adminPanel",false);show("schedulePanel",false);return;}
 const {data,error}=await client.from("staff_profiles").select("*").eq("user_id",user.id).single();
 if(error||!data||data.is_archived){await client.auth.signOut();msg("loginMessage","등록되지 않은 계정입니다. 관리자에게 문의하세요.");return load();}
 current=data;viewerOnly=data.role==="admin"&&VIEWER_IDS.includes(String(user.email||"").split("@")[0].toLowerCase());applyViewerMode();setTeacherTheme(viewerOnly?VIEWER_COLOR:data.theme_color);setTimeout(sendScheduleWindows,350);show("teacherLogout",data.role!=="admin"&&!data.must_change_password);show("historyButton",!data.must_change_password);show("historyPanel",false);show("loginPanel",false);show("accountPanel",true);show("adminTab",data.role==="admin"&&!data.must_change_password);
 $("welcome").textContent=data.display_name+" · "+(viewerOnly?"조회 전용 관리자":data.role==="admin"?"관리자":"선생님");
 $("changeNotice").textContent=data.must_change_password?"첫 로그인입니다. 다른 기능을 사용하기 전에 비밀번호를 변경하세요.":"필요할 때 비밀번호를 변경할 수 있어요.";
 show("schedulePanel",!data.must_change_password&&!viewerOnly);show("passwordArea",!!data.must_change_password);show("adminPanel",false);$("adminTab").textContent=viewerOnly?"관리자 페이지":"관리자";
 if(viewerOnly){if(data.must_change_password)return;await staff();const state=readPage();if(state?.userId===current.user_id&&state.section==="history")await openHistory(state);else if(state?.userId===current.user_id&&state.section==="password")$("passwordTab").click();else openViewerAdmin(state?.userId===current.user_id?state:null);return}
 if(data.role==="admin"&&!data.must_change_password){const isReload=performance.getEntriesByType("navigation")[0]?.type==="reload";const requested=isReload?null:new URLSearchParams(location.search).get("viewTeacher");if(new URLSearchParams(location.search).has("viewTeacher")){const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete("viewTeacher");history.replaceState(null,"",cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);}await staff();if(!requested)await restorePage();if(requested&&Array.from($("viewTeacher").options).some(o=>o.value===requested)){$("adminTab").click();document.querySelector('[data-pane="view"]')?.click();$("viewTeacher").value=requested;$("viewTeacher").dispatchEvent(new Event("change"));const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete("viewTeacher");history.replaceState(null,"",cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);}}
 if(data.role!=="admin")await restorePage();
}
$("loginForm").onsubmit=async e=>{
 e.preventDefault();msg("loginMessage","로그인 확인 중...");
 const name=$("username").value.trim();
 if(!/^[A-Za-z][A-Za-z0-9_-]{1,30}$/.test(name)){msg("loginMessage","아이디를 확인해 주세요.");return;}
 const {error}=await client.auth.signInWithPassword({email:name.toLowerCase()+"@accounts.evo-ai.invalid",password:$("password").value});
 $("password").value="";
 if(error){msg("loginMessage","아이디 또는 비밀번호가 올바르지 않습니다.");return;}
 msg("loginMessage","");await load();
};
$("changeForm").onsubmit=async e=>{
 e.preventDefault();const p=$("newPassword").value;
 if(p.length<6||p!==$("confirmPassword").value){msg("accountMessage","6자 이상이며 서로 일치하는 비밀번호를 입력해 주세요.");return;}
 const {error}=await client.auth.updateUser({password:p});
 if(error){msg("accountMessage",error.message);return;}
 const {error:flagError}=await client.rpc("confirm_my_password_change");
 $("newPassword").value="";$("confirmPassword").value="";
 msg("accountMessage",flagError?"비밀번호는 변경됐지만 상태 업데이트에 실패했습니다. 관리자에게 문의하세요.":"비밀번호가 변경됐습니다.");
 await load();
};
$("scheduleTab").onclick=()=>{if(current?.must_change_password)return;show("schedulePanel",true);show("historyPanel",false);show("adminPanel",false);show("passwordArea",false);savePage("schedule")};
$("adminTab").onclick=()=>{if(current?.role!=="admin"||current.must_change_password)return;if(viewerOnly){openViewerAdmin();return}const opening=$("adminPanel").classList.contains("hidden");show("schedulePanel",!opening);show("historyPanel",false);show("adminPanel",opening);show("passwordArea",false);$("adminTab").textContent=opening?"시간표로 돌아가기":"관리자";savePage(opening?"admin":"schedule",{pane:document.querySelector("[data-pane].active")?.dataset.pane||"add"})};
$("passwordTab").onclick=()=>{show("schedulePanel",false);show("historyPanel",false);show("adminPanel",false);show("passwordArea",true);savePage("password")};
$("logout").onclick=async()=>{clearPage();await client.auth.signOut();await load()};
let historyPeriods=[];let historyWindows=[];let historyPreviewCleanup=null;let historyTeachers=new Map();
async function openHistory(restore=null){
if(!current||current.must_change_password)return;
show("schedulePanel",false);show("adminPanel",false);show("historyPanel",true);savePage("history");msg("historyMessage","불러오는 중...");
const [periodsResult,windowsResult]=await Promise.all([client.from("schedule_periods").select("id,label,start_date,end_date,class_name,teacher_id").order("start_date",{ascending:false}),client.from("academy_schedule_windows").select("id,start_date,end_date,label,holidays,holiday_names,special_days,special_day_exceptions")]);
 if(periodsResult.error||windowsResult.error){msg("historyMessage",(periodsResult.error||windowsResult.error).message);return}
 historyWindows=windowsResult.data||[];const existingWindows=new Set(historyWindows.map(w=>w.start_date+"|"+w.end_date));
 historyPeriods=(periodsResult.data||[]).filter(p=>(current.role==="admin"||p.teacher_id===current.user_id)&&existingWindows.has(p.start_date+"|"+p.end_date));
 const teacherPicker=$("historyTeacher");teacherPicker.replaceChildren(new Option("전체 선생님",""));
 historyTeachers=new Map();
 if(current.role==="admin"){
  const {data:staff,error:staffError}=await client.from("staff_profiles").select("user_id,display_name").order("display_name");
  if(staffError){msg("historyMessage","선생님 목록 조회 실패: "+staffError.message);return}
  for(const person of staff||[]){historyTeachers.set(person.user_id,person.display_name);if(historyPeriods.some(p=>p.teacher_id===person.user_id))teacherPicker.add(new Option(person.display_name,person.user_id))}
 }
 const select=$("historyClass");select.replaceChildren(new Option("전체 반",""));
for(const name of [...new Set(historyPeriods.map(p=>p.class_name||"미지정"))])select.add(new Option(name,name));
 const periodSelect=$("historyWindow");periodSelect.replaceChildren();const availableKeys=new Set(historyPeriods.map(p=>p.start_date+"|"+p.end_date));for(const w of (windowsResult.data||[]).filter(w=>availableKeys.has(w.start_date+"|"+w.end_date)).sort((a,b)=>b.start_date.localeCompare(a.start_date))){periodSelect.add(new Option((w.label?w.label+" · ":"")+w.start_date+" ~ "+w.end_date,w.start_date+"|"+w.end_date))}
if(restore){for(const [id,value] of [["historyTeacher",restore.historyTeacher],["historyClass",restore.historyClass],["historyWindow",restore.historyWindow]]){if(value&&Array.from($(id).options).some(o=>o.value===value))$(id).value=value}}renderHistory();
}
async function viewHistory(p){savePage("history",{historyTeacher:$("historyTeacher").value,historyClass:$("historyClass").value,historyWindow:$("historyWindow").value,historyPeriodId:p.id});
 if(historyPreviewCleanup){historyPreviewCleanup();historyPreviewCleanup=null}
 const box=$("historyDetail");box.replaceChildren();
 const heading=document.createElement("h3");heading.textContent=(p.class_name||"수업")+" · "+(historyWindows.find(w=>w.start_date===p.start_date&&w.end_date===p.end_date)?.label||p.label||"수업 기간")+" · "+p.start_date+" ~ "+p.end_date;box.append(heading);
 const message=document.createElement("p");message.className="hint";message.textContent="캘린더를 불러오는 중입니다.";box.append(message);
 const [periodResult,cellsResult]=await Promise.all([
  client.from("schedule_periods").select("id,start_date,end_date,class_name,book,vocab_start,approved_at").eq("id",p.id).single(),
  client.from("schedule_cells").select("lesson_date,inclass,vocab_base,troom,homework,is_holiday").eq("period_id",p.id).order("lesson_date")
 ]);
 if(periodResult.error||cellsResult.error){message.textContent="조회 실패: "+(periodResult.error||cellsResult.error).message;return}
 const win=historyWindows.find(w=>w.start_date===p.start_date&&w.end_date===p.end_date);
 if(!win){message.textContent="삭제된 수업 기간은 조회할 수 없습니다.";return}
 const frame=document.createElement("iframe");frame.title="지난 스케줄표 달력 미리보기";frame.style.cssText="display:block;width:100%;height:980px;border:1px solid #d5dfeb;border-radius:8px;background:white";box.append(frame);
 const payload={type:"admin-schedule-preview",period:periodResult.data,window:win,cells:cellsResult.data||[]};
 let ready=false;const listener=event=>{
  if(event.source!==frame.contentWindow||event.origin!==location.origin)return;
  if(event.data?.type==="admin-schedule-ready"){ready=true;frame.contentWindow.postMessage(payload,location.origin)}
  if(event.data?.type==="admin-schedule-rendered"){message.textContent="캘린더 형식으로 불러왔습니다."}
  if(event.data?.type==="admin-schedule-error"){message.textContent="달력 표시 오류: "+event.data.message}
 };
 window.addEventListener("message",listener);
 historyPreviewCleanup=()=>{window.removeEventListener("message",listener);frame.remove()};
 frame.src="./?adminPreview=1&history=1&style=v126";
}
function historySave(extra={}){savePage("history",{historyTeacher:$("historyTeacher").value,historyClass:$("historyClass").value,historyWindow:$("historyWindow").value,historyPeriodId:null,...extra})}
function renderHistory(){if(historyPreviewCleanup){historyPreviewCleanup();historyPreviewCleanup=null}const nav=$("historyNav"),box=$("historyList");nav.replaceChildren();box.replaceChildren();$("historyDetail").replaceChildren();const period=$("historyWindow").value,isAdmin=current.role==="admin";const inPeriod=historyPeriods.filter(p=>!period||p.start_date+"|"+p.end_date===period);
 if(!inPeriod.length){nav.hidden=true;msg("historyMessage","이 기간에 저장된 시간표가 없습니다.");return}
 let items=inPeriod;
 if(isAdmin){nav.hidden=false;const ids=[...new Set(inPeriod.map(p=>p.teacher_id))].sort((a,b)=>(historyTeachers.get(a)||"").localeCompare(historyTeachers.get(b)||"","ko"));let teacher=$("historyTeacher").value;if(!ids.includes(teacher))teacher=ids[0];$("historyTeacher").value=teacher;
  const title=document.createElement("strong");title.className="history-nav-title";title.textContent="선생님 ("+ids.length+")";nav.append(title);
  for(const id of ids){const b=document.createElement("button");b.type="button";const count=inPeriod.filter(p=>p.teacher_id===id).length;b.textContent=(historyTeachers.get(id)||"선생님")+" · "+count+"반";b.classList.toggle("active",id===teacher);b.onclick=()=>{$("historyTeacher").value=id;$("historyClass").value="";historySave();renderHistory()};nav.append(b)}
  items=inPeriod.filter(p=>p.teacher_id===teacher)}
 else nav.hidden=true;
 items=[...items].sort((a,b)=>(a.class_name||"").localeCompare(b.class_name||"","ko"));
 msg("historyMessage",isAdmin?(historyTeachers.get($("historyTeacher").value)||"선생님")+" 선생님 · 시간표 "+items.length+"개":"시간표 "+items.length+"개");
 let cls=$("historyClass").value;if(!items.some(p=>(p.class_name||"미지정")===cls))cls=items[0]?(items[0].class_name||"미지정"):"";$("historyClass").value=cls;
 for(const p of items){const name=p.class_name||"미지정";const b=document.createElement("button");b.type="button";b.className="history-class-button";b.textContent=name;b.classList.toggle("active",name===cls);b.onclick=()=>{$("historyClass").value=name;for(const x of box.children)x.classList.toggle("active",x===b);viewHistory(p)};box.append(b)}
 const first=items.find(p=>(p.class_name||"미지정")===cls);if(first)viewHistory(first)}
$("historyWindow").onchange=()=>{historySave();renderHistory()};
$("historyButton").onclick=()=>{if(!$("historyPanel").classList.contains("hidden")){if(viewerOnly){openViewerAdmin()}else{show("historyPanel",false);show("schedulePanel",true);show("adminPanel",false);savePage("schedule")}if(historyPreviewCleanup){historyPreviewCleanup();historyPreviewCleanup=null}}else openHistory()};
async function adminCall(payload){
 const {data:{session}}=await client.auth.getSession();
 if(!session)throw Error("다시 로그인해 주세요.");
 const response=await fetch("https://eovntwuvjzvnztyxzwer.supabase.co/functions/v1/academy-admin",{method:"POST",headers:{"Content-Type":"application/json","apikey":"sb_publishable_XMxCvN3wguCsjUY-6GrR2g_HidFJtoc","Authorization":"Bearer "+session.access_token},body:JSON.stringify(payload)});
 const result=await response.json();if(!response.ok)throw Error(result.error||"요청 실패");return result;
}
$("createForm").onsubmit=async e=>{
 e.preventDefault();msg("adminMessage","계정 생성 중...");
 try{const name=$("newName").value.trim(),r=await adminCall({action:"create",name});msg("adminMessage",name+" 임시 비밀번호: "+r.temporary_password+"\n이 화면을 닫으면 다시 볼 수 없습니다.");$("newName").value="";await staff()}catch(err){msg("adminMessage",err.message)}
};
async function staff(){
 const {data,error}=await client.from("staff_profiles").select("user_id,display_name,role,theme_color,is_archived").eq("is_archived",false).order("display_name");
 if(error){msg("adminMessage",error.message);return;}
 const renameBox=$("renameList");renameBox.replaceChildren();
 const colorBox=$("colorList"),resetBox=$("resetList");const picker=$("viewTeacher");picker.replaceChildren(new Option("선생님 선택",""));colorBox.replaceChildren();resetBox.replaceChildren();
 for(const p of data){const isViewer=isViewerName(p.display_name)||(viewerOnly&&p.user_id===current?.user_id);if(!isViewer){const option=new Option(p.display_name+(p.role==="admin"?" (내 시간표)":""),p.user_id);option.dataset.color=p.theme_color;picker.add(option);}
 const row=document.createElement("div");row.className="staff";
 const label=document.createElement("strong");label.textContent=p.display_name+(p.role==="admin"?" (관리자)":"");
 const color=document.createElement("input");color.type="color";color.value=p.theme_color;color.title=p.display_name+" 테마 색상";
 color.onchange=async()=>{if(isReservedColor(color.value)){color.value=p.theme_color;msg("adminMessage","짙은 남색 계열은 조회 전용 관리자 계정 색상이라 선생님에게 지정할 수 없습니다. 다른 색상을 골라 주세요.");return}try{await adminCall({action:"color",user_id:p.user_id,color:color.value});msg("adminMessage",p.display_name+" 색상 저장 완료")}catch(e){msg("adminMessage",e.message)}};
 const reset=document.createElement("button");reset.type="button";reset.className="secondary";reset.textContent="비밀번호 초기화";
 reset.onclick=async()=>{if(!confirm(p.display_name+" 비밀번호를 초기화할까요?"))return;try{const r=await adminCall({action:"reset",user_id:p.user_id});msg("adminMessage",p.display_name+" 새 임시 비밀번호: "+r.temporary_password)}catch(e){msg("adminMessage",e.message)}};
 const renameRow=document.createElement("div");renameRow.className="staff rename-row";const renameLabel=document.createElement("strong");renameLabel.textContent=p.display_name;const renameInput=document.createElement("input");renameInput.value=p.display_name;renameInput.maxLength=31;renameInput.setAttribute("aria-label",p.display_name+" 변경할 이름");const renameButton=document.createElement("button");renameButton.type="button";renameButton.className="secondary";renameButton.textContent="이름 변경";renameButton.onclick=async()=>{const next=renameInput.value.trim();if(next===p.display_name)return;if(!/^[A-Za-z][A-Za-z0-9_-]{1,30}$/.test(next)){msg("adminMessage","영문으로 시작하는 2~31자 이름을 입력하세요.");return;}if(!confirm(p.display_name+" → "+next+" 이름을 변경할까요? 로그인 아이디는 유지됩니다."))return;renameButton.disabled=true;try{const {error}=await client.from("staff_profiles").update({display_name:next}).eq("user_id",p.user_id);if(error)throw error;await staff();msg("adminMessage",p.display_name+" → "+next+" 변경 완료");if(current?.user_id===p.user_id){current.display_name=next;$("welcome").textContent=next+" · 관리자";}}catch(err){msg("adminMessage",err.code==="23505"?"이미 사용 중인 이름입니다.":err.message)}finally{renameButton.disabled=false}};renameRow.append(renameLabel,renameInput,renameButton);if(p.role!=="admin"&&p.user_id!==current?.user_id){const removeButton=document.createElement("button");removeButton.type="button";removeButton.className="danger-button rename-delete";removeButton.textContent="선생님 삭제";removeButton.onclick=async()=>{if(!confirm(p.display_name+" 선생님을 삭제할까요?\n삭제하면 로그인할 수 없고 선생님 목록에서 사라집니다. 저장된 시간표는 지난 스케줄표 조회에 남아 있습니다."))return;if(!confirm("최종 확인: "+p.display_name+" 선생님을 정말 삭제하시겠습니까?"))return;removeButton.disabled=true;try{const {data:removed,error}=await client.from("staff_profiles").update({is_archived:true}).eq("user_id",p.user_id).select("user_id");if(error)throw error;if(!removed?.length)throw new Error("삭제 권한이 없거나 이미 삭제된 선생님입니다.");await staff();msg("adminMessage",p.display_name+" 선생님을 삭제했습니다.")}catch(err){msg("adminMessage","삭제 실패: "+err.message);removeButton.disabled=false}};renameRow.append(removeButton)}renameBox.append(renameRow);
 row.append(label,color);if(!isViewer)colorBox.appendChild(row);const rr=document.createElement("div");rr.className="staff";const name=document.createElement("strong");name.textContent=p.display_name;rr.append(name,reset);if(!(viewerOnly&&p.role==="admin"))resetBox.appendChild(rr);
 }
}
let openClassKey=null;
async function classPeriods(teacherId,className){const r=await client.from("schedule_periods").select("id,label,start_date,approved_at").eq("teacher_id",teacherId).eq("class_name",className);if(r.error)throw r.error;return r.data||[]}
async function renameClassExceptions(oldName,newName){const others=await client.from("teacher_classes").select("teacher_id").eq("class_name",oldName);if(others.error||(others.data||[]).length)return;const r=await client.from("academy_schedule_windows").select("id,special_day_exceptions");if(r.error)return;for(const w of r.data||[]){const ex=w.special_day_exceptions||{};let changed=false;const next={};for(const [d,list] of Object.entries(ex)){const arr=(list||[]).map(n=>{if(n===oldName){changed=true;return newName}return n});next[d]=[...new Set(arr)]}if(changed)await client.from("academy_schedule_windows").update({special_day_exceptions:next}).eq("id",w.id)}}
async function renameClass(p,oldName,newName,assignments){newName=String(newName||"").trim();if(!newName){msg("classesMessage","새 반 이름을 입력해 주세요.");return}if(newName===oldName){msg("classesMessage","지금과 같은 이름입니다.");return}if(assignments.some(a=>a.teacher_id===p.user_id&&a.class_name===newName)){msg("classesMessage",p.display_name+" 선생님에게 이미 "+newName+" 반이 있습니다.");return}
 try{const periods=await classPeriods(p.user_id,oldName);const clash=await classPeriods(p.user_id,newName);if(clash.some(c=>periods.some(x=>x.start_date===c.start_date))){msg("classesMessage",newName+" 이름으로 같은 기간에 저장된 시간표가 이미 있어 바꿀 수 없습니다.");return}
  if(!confirm(p.display_name+" 선생님의 "+oldName+" 반 이름을 "+newName+"(으)로 바꿀까요?\n저장된 시간표 "+periods.length+"개(승인된 시간표 포함)도 함께 바뀝니다. 시간표 위쪽에 표시되는 반 이름도 새 이름으로 바뀝니다."))return;
  const ins=await client.from("teacher_classes").insert({teacher_id:p.user_id,class_name:newName});if(ins.error)throw ins.error;
  // 승인된 시간표는 반 이름 변경이 잠겨 있어, 관리자 권한으로 승인을 잠시 풀고 이름을 바꾼 뒤 같은 승인 시각으로 되돌립니다.
  const done=[];const approvedAt=new Map(periods.map(x=>[x.id,x.approved_at]));try{for(const x of periods){const at=approvedAt.get(x.id);if(at){const a=await client.from("schedule_periods").update({approved_at:null}).eq("id",x.id);if(a.error)throw a.error}const u=await client.from("schedule_periods").update({class_name:newName}).eq("id",x.id);if(u.error){if(at)await client.from("schedule_periods").update({approved_at:at}).eq("id",x.id);throw u.error}done.push(x);if(at){const b=await client.from("schedule_periods").update({approved_at:at}).eq("id",x.id);if(b.error)throw b.error}}}catch(err){for(const x of done){const at=approvedAt.get(x.id);if(at)await client.from("schedule_periods").update({approved_at:null}).eq("id",x.id);await client.from("schedule_periods").update({class_name:oldName}).eq("id",x.id);if(at)await client.from("schedule_periods").update({approved_at:at}).eq("id",x.id)}await client.from("teacher_classes").delete().eq("teacher_id",p.user_id).eq("class_name",newName);throw err}
  const del=await client.from("teacher_classes").delete().eq("teacher_id",p.user_id).eq("class_name",oldName);if(del.error)throw del.error;
  await renameClassExceptions(oldName,newName);classOptions=null;openClassKey=p.user_id+"|"+newName;msg("classesMessage",oldName+" → "+newName+" 이름 변경 완료 (시간표 "+periods.length+"개 함께 변경)");loadTeacherClasses()}catch(err){msg("classesMessage","이름 변경 실패: "+err.message)}}
async function moveClass(p,name,target,assignments){if(!target){msg("classesMessage","넘겨받을 선생님을 골라 주세요.");return}if(assignments.some(a=>a.teacher_id===target.user_id&&a.class_name===name)){msg("classesMessage",target.display_name+" 선생님에게 이미 "+name+" 반이 있습니다. 먼저 반 이름을 바꿔 주세요.");return}
 try{const periods=await classPeriods(p.user_id,name);const clash=await classPeriods(target.user_id,name);if(clash.some(c=>periods.some(x=>x.start_date===c.start_date))){msg("classesMessage",target.display_name+" 선생님에게 같은 기간의 "+name+" 시간표가 이미 있어 넘길 수 없습니다.");return}
  if(!confirm(p.display_name+" 선생님의 "+name+" 반을 "+target.display_name+" 선생님에게 넘길까요?\n저장된 시간표 "+periods.length+"개도 함께 넘어갑니다."))return;
  const ins=await client.from("teacher_classes").insert({teacher_id:target.user_id,class_name:name});if(ins.error)throw ins.error;
  if(periods.length){const up=await client.from("schedule_periods").update({teacher_id:target.user_id}).eq("teacher_id",p.user_id).eq("class_name",name);if(up.error){await client.from("teacher_classes").delete().eq("teacher_id",target.user_id).eq("class_name",name);throw up.error}}
  const del=await client.from("teacher_classes").delete().eq("teacher_id",p.user_id).eq("class_name",name);if(del.error)throw del.error;
  classOptions=null;openClassKey=null;msg("classesMessage",name+" 반을 "+target.display_name+" 선생님에게 넘겼습니다 (시간표 "+periods.length+"개 함께 이동)");loadTeacherClasses()}catch(err){msg("classesMessage","넘기기 실패: "+err.message)}}
function classManagePanel(p,item,profiles,assignments){const panel=document.createElement("div");panel.className="class-manage-panel";const title=document.createElement("strong");title.textContent=item.class_name+" 반 관리";const info=document.createElement("p");info.className="hint";info.textContent="저장된 시간표를 확인하는 중…";classPeriods(p.user_id,item.class_name).then(list=>{info.textContent=list.length?"저장된 시간표 "+list.length+"개("+list.map(x=>x.label||x.start_date).join(", ")+")가 함께 바뀝니다."+(list.some(x=>x.approved_at)?" · 승인된 시간표 "+list.filter(x=>x.approved_at).length+"개는 승인 상태 그대로 바뀌어요.":""):"저장된 시간표가 아직 없습니다."}).catch(()=>{info.textContent=""});
 const row=(label,...els)=>{const r=document.createElement("div");r.className="cm-row";const l=document.createElement("span");l.className="cm-label";l.textContent=label;r.append(l,...els);return r};
 const nameInput=document.createElement("input");nameInput.value=item.class_name;nameInput.maxLength=40;const renameBtn=document.createElement("button");renameBtn.type="button";renameBtn.textContent="이름 변경";renameBtn.onclick=()=>renameClass(p,item.class_name,nameInput.value,assignments);
 const sel=document.createElement("select");sel.add(new Option("선생님 선택",""));for(const t of profiles)if(t.user_id!==p.user_id&&!isViewerName(t.display_name))sel.add(new Option(t.display_name+(t.role==="admin"?" (관리자)":""),t.user_id));const moveBtn=document.createElement("button");moveBtn.type="button";moveBtn.textContent="넘기기";moveBtn.onclick=()=>moveClass(p,item.class_name,profiles.find(t=>t.user_id===sel.value),assignments);
 const removeBtn=document.createElement("button");removeBtn.type="button";removeBtn.className="secondary";removeBtn.textContent="제외";removeBtn.onclick=async()=>{if(!confirm(p.display_name+" 선생님의 "+item.class_name+" 반을 담당 목록에서 제외할까요? 저장된 시간표는 유지됩니다."))return;const r=await client.from("teacher_classes").delete().eq("teacher_id",p.user_id).eq("class_name",item.class_name);if(r.error)msg("classesMessage",r.error.message);else{openClassKey=null;msg("classesMessage",item.class_name+" 담당 반 제외 완료");loadTeacherClasses()}};const keep=document.createElement("small");keep.className="hint";keep.textContent="시간표는 남아 있어요";
 const warn=document.createElement("p");warn.className="cm-warn";warn.textContent="※ 승인된 시간표도 승인 상태를 그대로 유지한 채 함께 바뀌어요.";
 panel.append(title,info,row("반 이름 변경",nameInput,renameBtn),row("다른 선생님에게 넘기기",sel,moveBtn),row("담당 반에서 제외",removeBtn,keep),warn);return panel}
// ===== Session 출력: 한 수업 기간(Session)의 승인된 시간표를 모아 A4 한 장씩 출력 =====
let sessionData=null;
async function loadSessionPrint(){const sel=$("sessionWindow"),list=$("sessionList");msg("sessionMessage","불러오는 중…");list.replaceChildren();
 const [w,p,s]=await Promise.all([client.from("academy_schedule_windows").select("id,label,start_date,end_date,holidays,holiday_names,special_days,special_day_exceptions").order("start_date",{ascending:false}),client.from("schedule_periods").select("id,label,start_date,end_date,class_name,teacher_id,book,approved_at").not("approved_at","is",null),client.from("staff_profiles").select("user_id,display_name,theme_color")]);
 if(w.error||p.error||s.error){msg("sessionMessage","불러오기 실패: "+(w.error||p.error||s.error).message);return}
 sessionData={windows:w.data||[],periods:p.data||[],staff:new Map((s.data||[]).map(x=>[x.user_id,x]))};
 const keep=sel.value;sel.replaceChildren();for(const win of sessionData.windows){const n=sessionData.periods.filter(x=>x.start_date===win.start_date&&x.end_date===win.end_date).length;sel.add(new Option((win.label?win.label+" · ":"")+win.start_date+" ~ "+win.end_date+" (승인 "+n+"개)",win.id))}
 if(keep&&[...sel.options].some(o=>o.value===keep))sel.value=keep;renderSessionList()}
function sessionItems(){const win=sessionData?.windows.find(w=>w.id===$("sessionWindow").value);if(!win)return{win:null,items:[]};const name=id=>sessionData.staff.get(id)?.display_name||"선생님";
 const items=sessionData.periods.filter(x=>x.start_date===win.start_date&&x.end_date===win.end_date).sort((a,b)=>name(a.teacher_id).localeCompare(name(b.teacher_id),"ko")||(a.class_name||"").localeCompare(b.class_name||"","ko",{numeric:true}));return{win,items}}
function renderSessionList(){const list=$("sessionList");list.replaceChildren();const {win,items}=sessionItems();if(!win){msg("sessionMessage","등록된 수업 기간이 없습니다.");updateSessionCount();return}
 if(!items.length){msg("sessionMessage","이 Session에 승인된 시간표가 없습니다.");updateSessionCount();return}msg("sessionMessage","");
 const tools=document.createElement("div");tools.className="session-tools";const all=document.createElement("button");all.type="button";all.className="secondary";all.textContent="전체 선택";all.onclick=()=>{list.querySelectorAll("input[type=checkbox]").forEach(c=>c.checked=true);updateSessionCount()};const none=document.createElement("button");none.type="button";none.className="secondary";none.textContent="전체 해제";none.onclick=()=>{list.querySelectorAll("input[type=checkbox]").forEach(c=>c.checked=false);updateSessionCount()};tools.append(all,none);list.append(tools);
 let group=null,lastTeacher=null;for(const p of items){if(p.teacher_id!==lastTeacher){lastTeacher=p.teacher_id;group=document.createElement("div");group.className="session-group";const t=sessionData.staff.get(p.teacher_id);const h=document.createElement("strong");h.textContent=(t?.display_name||"선생님");const sw=document.createElement("span");sw.className="session-swatch";sw.style.background=t?.theme_color||"#27538d";h.prepend(sw);group.append(h);const g=document.createElement("div");g.className="session-grid";group.append(g);list.append(group)}
  const lab=document.createElement("label");lab.className="session-item";const cb=document.createElement("input");cb.type="checkbox";cb.checked=true;cb.value=p.id;cb.onchange=updateSessionCount;const small=document.createElement("small");small.textContent=p.book||"";lab.append(cb," "+(p.class_name||"반")+" ",small);group.lastChild.append(lab)}
 updateSessionCount()}
function updateSessionCount(){const n=$("sessionList").querySelectorAll("input[type=checkbox]:checked").length;const b=$("sessionPrint");b.textContent=n?"선택한 시간표 출력 ("+n+"장)":"출력할 시간표를 선택해 주세요";b.disabled=!n}
function renderSheetForPrint(p,win){return new Promise(async(resolve,reject)=>{
 const [period,cells]=await Promise.all([client.from("schedule_periods").select("id,start_date,end_date,class_name,book,vocab_start,approved_at").eq("id",p.id).single(),client.from("schedule_cells").select("lesson_date,inclass,vocab_base,troom,homework,is_holiday").eq("period_id",p.id).order("lesson_date")]);
 if(period.error||cells.error){reject(period.error||cells.error);return}
 const color=sessionData.staff.get(p.teacher_id)?.theme_color||"#27538d";const frame=document.createElement("iframe");frame.setAttribute("aria-hidden","true");frame.style.cssText="position:fixed;left:-20000px;top:0;width:1123px;height:794px;border:0;visibility:hidden";
 const payload={type:"admin-schedule-preview",period:period.data,window:win,cells:cells.data||[]};let done=false;
 const finish=(err,val)=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener("message",listener);frame.remove();err?reject(err):resolve(val)};
 const timer=setTimeout(()=>finish(new Error("시간표를 불러오는 데 시간이 너무 오래 걸립니다.")),25000);
 const listener=event=>{if(event.source!==frame.contentWindow||event.origin!==location.origin)return;
  if(event.data?.type==="admin-schedule-ready")frame.contentWindow.postMessage(payload,location.origin);
  if(event.data?.type==="admin-schedule-error")finish(new Error(event.data.message||"표시 오류"));
  if(event.data?.type==="admin-schedule-rendered")setTimeout(()=>{try{const d=frame.contentDocument;d.querySelectorAll("textarea").forEach(t=>t.textContent=t.value);d.querySelectorAll("input").forEach(i=>i.setAttribute("value",i.value));const sheet=d.getElementById("sheet");if(!sheet)throw new Error("시간표 영역을 찾지 못했습니다.");const head=[...d.head.querySelectorAll('link[rel="stylesheet"],style')].filter(e=>!(e.href||"").includes("cdn.")).map(e=>e.tagName==="LINK"?'<link rel="stylesheet" href="'+e.href+'">':e.outerHTML).join("");finish(null,{vars:d.documentElement.style.cssText,html:sheet.outerHTML,bodyClass:d.body.className,head})}catch(e){finish(e)}},300)};
 window.addEventListener("message",listener);document.body.append(frame);frame.src="./?adminPreview=1&history=1&style=v126&theme="+encodeURIComponent(color)})}
async function printSession(){const {win,items}=sessionItems();const ids=new Set([...$("sessionList").querySelectorAll("input[type=checkbox]:checked")].map(c=>c.value));const chosen=items.filter(p=>ids.has(p.id));if(!win||!chosen.length)return;
 const btn=$("sessionPrint");btn.disabled=true;const pages=[];const failed=[];
 try{for(let i=0;i<chosen.length;i++){const p=chosen[i];msg("sessionMessage","출력 준비 중… "+(i+1)+" / "+chosen.length+" ("+(sessionData.staff.get(p.teacher_id)?.display_name||"")+" · "+(p.class_name||"")+")");try{pages.push(await renderSheetForPrint(p,win))}catch(e){failed.push((p.class_name||"반")+": "+e.message)}}
  if(!pages.length){msg("sessionMessage","출력할 시간표를 만들지 못했습니다. "+failed.join(" / "));return}
  const out=document.createElement("iframe");out.setAttribute("aria-hidden","true");out.style.cssText="position:fixed;left:-20000px;top:0;width:1123px;height:794px;border:0";document.body.append(out);
  const doc=out.contentDocument;doc.open();doc.write('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><base href="'+new URL("./",location.href).href+'"><title>'+(win.label||"Session")+' 시간표 출력</title>'+pages[0].head+'<style>.session-page{break-after:page;page-break-after:always}.session-page:last-child{break-after:auto;page-break-after:auto}body{margin:0;background:#fff}</style></head><body class="'+(pages[0].bodyClass||"").replace(/"/g,"")+'">'+pages.map(pg=>'<div class="session-page" style="'+pg.vars.replace(/"/g,"&quot;")+'">'+pg.html+"</div>").join("")+"</body></html>");doc.close();
  await Promise.all([...doc.querySelectorAll('link[rel="stylesheet"]')].map(l=>new Promise(r=>{if(l.sheet)return r();l.onload=r;l.onerror=r;setTimeout(r,4000)})));await new Promise(r=>setTimeout(r,300));
  msg("sessionMessage",pages.length+"장 출력 창을 열었습니다."+(failed.length?" (실패 "+failed.length+"개: "+failed.join(" / ")+")":""));
  out.contentWindow.focus();out.contentWindow.print();setTimeout(()=>out.remove(),60000)}
 finally{btn.disabled=false;updateSessionCount()}}

async function loadTeacherClasses(){
 const box=$("classesList");box.textContent="담당 반을 불러오는 중...";
 const [profiles,assignments]=await Promise.all([client.from("staff_profiles").select("user_id,display_name,role").eq("is_archived",false).order("display_name"),client.from("teacher_classes").select("teacher_id,class_name")]);
 if(profiles.error||assignments.error){msg("classesMessage",profiles.error?.message||assignments.error?.message);return;}
 box.replaceChildren();msg("classesMessage","");
 for(const p of profiles.data||[]){
  if(isViewerName(p.display_name))continue;
  const section=document.createElement("div");section.className="staff";section.style.cssText="display:block;margin:12px 0;padding:14px";
  const heading=document.createElement("strong");heading.textContent=p.display_name+(p.role==="admin"?" (관리자)":"");section.append(heading);
  const chips=document.createElement("div");chips.style.cssText="display:flex;flex-wrap:wrap;gap:7px;margin:10px 0";section.append(chips);
  for(const item of (assignments.data||[]).filter(a=>a.teacher_id===p.user_id)){
   if(viewerOnly){const tag=document.createElement("span");tag.textContent=item.class_name;tag.style.cssText="padding:7px 12px;border-radius:8px;background:#e6ebf5;color:#233a59;font-size:14px";chips.append(tag);continue}const key=p.user_id+"|"+item.class_name;const btn=document.createElement("button");btn.type="button";btn.className="secondary class-chip"+(openClassKey===key?" active-chip":"");btn.textContent=item.class_name+" ⋯";btn.title="반 이름 변경 · 다른 선생님에게 넘기기 · 담당 반에서 제외";btn.onclick=()=>{openClassKey=openClassKey===key?null:key;loadTeacherClasses()};chips.append(btn);
  }
  const openItem=(assignments.data||[]).find(a=>a.teacher_id===p.user_id&&openClassKey===p.user_id+"|"+a.class_name);
  if(!chips.children.length)chips.textContent="등록된 담당 반 없음";
  const line=document.createElement("div");line.style.cssText="display:flex;gap:8px;flex-wrap:wrap";
  const input=document.createElement("input");input.placeholder="새 반 이름 (예: M6)";input.maxLength=40;input.style.maxWidth="210px";
  const add=document.createElement("button");add.type="button";add.textContent="반 추가";
  add.onclick=async()=>{const name=input.value.trim();if(!name){msg("classesMessage","반 이름을 입력해 주세요.");return}if((assignments.data||[]).some(a=>a.teacher_id===p.user_id&&a.class_name===name)){msg("classesMessage","이미 등록된 반입니다.");return}const r=await client.from("teacher_classes").insert({teacher_id:p.user_id,class_name:name});if(r.error)msg("classesMessage",r.error.message);else{msg("classesMessage",p.display_name+" · "+name+" 반 추가 완료");loadTeacherClasses();}};
  if(openItem&&!viewerOnly)section.append(classManagePanel(p,openItem,(profiles.data||[]),(assignments.data||[])));
  line.append(input,add);if(!viewerOnly)section.append(line);box.append(section);
 }
}
document.getElementById("topAdminSlot").appendChild(document.getElementById("adminTab"));
document.querySelectorAll("[data-pane]").forEach(button=>button.onclick=()=>{const pane=button.dataset.pane;if(viewerOnly&&!VIEWER_PANES.includes(pane))return;document.querySelectorAll("[data-pane]").forEach(b=>b.classList.toggle("active",b===button));show("addPane",pane==="add");show("viewPane",pane==="view");show("sessionPane",pane==="session");if(pane==="session")loadSessionPrint();show("windowsPane",pane==="windows");show("colorPane",pane==="color");show("classesPane",pane==="classes");if(pane==="classes")loadTeacherClasses();show("resetPane",pane==="reset");if(pane==="password"){$("passwordTab").click();}else savePage("admin",{pane});});
$("adminLogout").onclick=()=>{$("logout").click()};
$("sessionWindow").onchange=renderSessionList;$("sessionPrint").onclick=printSession;
$("teacherLogout").onclick=async()=>{await client.auth.signOut();await load()};
$("viewTeacher").onchange=async()=>{savePage("admin",{pane:"view",viewTeacher:$("viewTeacher").value});const picker=$("viewTeacher"),opt=picker.selectedOptions[0],box=$("teacherView");if(!picker.value){box.textContent="선생님을 선택해 주세요.";return;}const hex=opt.dataset.color||"#27538d";box.style.setProperty("--viewer-color",hex);box.style.background=hex+"22";box.style.border="2px solid "+hex;box.replaceChildren();const heading=document.createElement("h3");heading.textContent=opt.text+" 선생님 시간표";heading.style.color=hex;box.append(heading);const {data,error}=await client.from("schedule_periods").select("id,label,start_date,end_date,approved_at,class_name,book").eq("teacher_id",picker.value).order("start_date",{ascending:false});const {data:activeWindows,error:windowsError}=await client.from("academy_schedule_windows").select("start_date,end_date,label");const latestWindows=[...(activeWindows||[])].sort((a,b)=>b.start_date.localeCompare(a.start_date)||b.end_date.localeCompare(a.end_date)).slice(0,3);const activeWindowKeys=new Set(latestWindows.map(w=>w.start_date+"|"+w.end_date));const visiblePeriods=windowsError?[]:(data||[]).filter(p=>activeWindowKeys.has(p.start_date+"|"+p.end_date));const activeWindowNames=new Map((activeWindows||[]).map(w=>[w.start_date+"|"+w.end_date,w.label]));const periodDisplay=p=>{const name=activeWindowNames.get(p.start_date+"|"+p.end_date);return (name?name+" · ":"")+p.start_date+" ~ "+p.end_date};const note=document.createElement("p");note.textContent=windowsError?"수업 기간 목록을 불러오지 못했습니다: "+windowsError.message:error?"시간표를 불러오지 못했습니다: "+error.message:visiblePeriods.length?"저장된 시간표 기간: "+visiblePeriods.map(periodDisplay).join(", "):"현재 등록된 수업 기간에 해당하는 저장 시간표가 없습니다.";box.append(note);if(error||windowsError||!visiblePeriods.length)return;
const category=document.createElement("select");category.setAttribute("aria-label","수업 선택");for(const name of [...new Set(visiblePeriods.map(p=>p.class_name||"Inter Bridge 1"))])category.add(new Option(name,name));box.append(category);const periodTabs=document.createElement("nav");periodTabs.className="admin-period-tabs";box.append(periodTabs);const choose=document.createElement("select");choose.setAttribute("aria-label","수업 기간 선택");choose.style.display="none";box.append(choose);function fillPeriods(){choose.replaceChildren();for(const p of visiblePeriods.filter(p=>(p.class_name||"Inter Bridge 1")===category.value).sort((a,b)=>b.start_date.localeCompare(a.start_date))){choose.add(new Option(periodDisplay(p),p.id))}renderPeriodTabs()}function renderPeriodTabs(){periodTabs.replaceChildren();for(const opt of [...choose.options]){const btn=document.createElement("button");btn.type="button";btn.className="admin-period-tab"+(opt.value===choose.value?" active":"");btn.textContent=opt.textContent;btn.onclick=()=>{choose.value=opt.value;render()};periodTabs.append(btn)}}fillPeriods();
const approval=document.createElement("button");approval.type="button";approval.style.marginLeft="10px";approval.hidden=viewerOnly;box.append(approval);const textbookTitle=document.createElement("h3");textbookTitle.className="admin-textbook-title";box.append(textbookTitle);const previewActions=document.createElement("div");previewActions.style.cssText="display:flex;justify-content:flex-end;gap:10px;margin:12px 0";const printButton=document.createElement("button");printButton.type="button";printButton.textContent="선택한 시간표 A4 한 페이지 인쇄";previewActions.append(printButton);box.append(previewActions);const preview=document.createElement("iframe");preview.title="선생님 시간표 인쇄 미리보기";preview.style.cssText="width:100%;height:900px;border:1px solid #d5dfeb;border-radius:8px;background:white";preview.src="./?adminPreview=1&theme="+encodeURIComponent(hex)+"&style=v121";box.append(preview);let pendingPreview=null,previewReady=false;const previewStatus=document.createElement("p");previewStatus.className="hint";previewStatus.textContent="시간표를 불러오는 중입니다.";box.insertBefore(previewStatus,preview);const previewListener=event=>{if(event.source!==preview.contentWindow||event.origin!==location.origin)return;if(event.data?.type==="admin-schedule-ready"){previewReady=true;if(pendingPreview)preview.contentWindow.postMessage(pendingPreview,location.origin)}if(event.data?.type==="admin-schedule-rendered"){if(event.data.periodId!==pendingPreview?.period?.id)return;const count=event.data.rowCount||0;previewStatus.textContent=count?"선택한 "+(pendingPreview.period.class_name||"")+" 시간표를 불러왔습니다.":"달력 표를 표시하지 못했습니다. 아래 보조 시간표를 확인해 주세요.";scroll.style.display=count?"none":"block";}if(event.data?.type==="admin-schedule-error"){previewStatus.textContent="달력 표시 오류: "+event.data.message+" · 아래 보조 시간표를 표시합니다.";scroll.style.display="block";}};window.addEventListener("message",previewListener);preview.addEventListener("load",()=>{if(pendingPreview&&preview.contentWindow)preview.contentWindow.postMessage(pendingPreview,location.origin)});printButton.onclick=()=>{if(!pendingPreview)return;preview.contentWindow.focus();preview.contentWindow.print()};const table=document.createElement("table");table.className="teacher-table";const scroll=document.createElement("div");scroll.className="admin-calendar-scroll";scroll.append(table);scroll.style.display="none";box.append(scroll);
async function render(){const selected=visiblePeriods.find(p=>p.id===choose.value);approval.textContent=selected?.approved_at?"승인 취소":"시간표 승인";approval.style.background=selected?.approved_at?"#b45309":"#167347";approval.style.color="white";textbookTitle.textContent=selected?.book||"교재명 미등록";renderPeriodTabs();table.replaceChildren();const {data:cells,error:cellError}=await client.from("schedule_cells").select("lesson_date,inclass,vocab_base,troom,homework,is_holiday").eq("period_id",choose.value).order("lesson_date");if(cellError){table.textContent=cellError.message;return}const {data:win}=await client.from("academy_schedule_windows").select("id,label,start_date,end_date,holidays,holiday_names,special_days,special_day_exceptions").eq("start_date",selected.start_date).maybeSingle();pendingPreview={type:"admin-schedule-preview",period:selected,window:win||{},cells:cells||[]};previewReady=false;previewStatus.textContent="선택한 "+selected.class_name+" 시간표를 불러오는 중입니다.";scroll.style.display="block";preview.src="./?adminPreview=1&theme="+encodeURIComponent(hex)+"&periodId="+encodeURIComponent(selected.id)+"&revision=140";
const head=document.createElement("tr");for(const name of ["항목","월요일","화요일","수요일","목요일","금요일"]){const th=document.createElement("th");th.textContent=name;head.append(th)}table.append(head);
const byDate=new Map((cells||[]).map(c=>[c.lesson_date,c]));
const dates=[];const first=new Date(selected.start_date+"T12:00:00"),last=new Date(selected.end_date+"T12:00:00");
const monday=new Date(first);monday.setDate(first.getDate()-((first.getDay()+6)%7));
for(let d=new Date(monday);d<=last;d.setDate(d.getDate()+7)){const week=[];for(let k=0;k<5;k++){const x=new Date(d);x.setDate(d.getDate()+k);week.push(x.toISOString().slice(0,10))}dates.push(week)}
for(const week of dates){
 const dateRow=document.createElement("tr");dateRow.className="admin-date-row";const dateLabel=document.createElement("th");dateLabel.textContent="날짜";dateRow.append(dateLabel);
 for(const day of week){const td=document.createElement("td");const c=byDate.get(day);td.textContent=day.slice(5).replace("-","/")+" ("+["일","월","화","수","목","금","토"][new Date(day+"T12:00:00").getDay()]+")";if(day<selected.start_date||day>selected.end_date)td.className="admin-off";else if(c?.is_holiday)td.className="admin-holiday";dateRow.append(td)}table.append(dateRow);
 const showHomework=(cells||[]).some(c=>c.homework);
 const showVocab=(cells||[]).some(c=>c.vocab_base);
 for(const [label,field] of [["Inclass","inclass"],...(showVocab?[["Vocab.","vocab_base"]]:[]),["T-Room","troom"],...(showHomework?[["Homework","homework"]]:[])]){
 const tr=document.createElement("tr");tr.className="admin-lesson-row";const th=document.createElement("th");th.textContent=label;tr.append(th);
 for(const day of week){const td=document.createElement("td");const c=byDate.get(day);if(day<selected.start_date||day>selected.end_date){td.className="admin-off"}else if(c?.is_holiday){td.textContent=field==="inclass"?"휴무일":"";td.className="admin-holiday"}else{td.textContent=c?.[field]||""}tr.append(td)}table.append(tr);
 }
}
}
approval.onclick=async()=>{if(viewerOnly)return;const selected=data.find(p=>p.id===choose.value);if(!selected)return;const next=selected.approved_at?null:new Date().toISOString();if(!confirm(next?"이 시간표를 승인하고 선생님의 수정·삭제를 잠글까요?":"승인을 취소하고 선생님의 수정·삭제를 허용할까요?"))return;const result=await client.from("schedule_periods").update({approved_at:next}).eq("id",selected.id);if(result.error){alert(result.error.message);return}selected.approved_at=next;await render()};category.onchange=async()=>{fillPeriods();await render()};choose.onchange=render;await render();
};
const recommendedPublicHolidays={
2026:{"2026-01-01":"신정","2026-02-16":"설날 연휴","2026-02-17":"설날","2026-02-18":"설날 연휴","2026-03-02":"삼일절 대체공휴일","2026-05-01":"노동절","2026-05-05":"어린이날","2026-05-25":"부처님오신날 대체공휴일","2026-06-03":"지방선거일","2026-07-17":"제헌절","2026-08-17":"광복절 대체공휴일","2026-09-24":"추석 연휴","2026-09-25":"추석 연휴","2026-10-05":"개천절 대체공휴일","2026-10-09":"한글날","2026-12-25":"성탄절"},
2027:{"2027-01-01":"신정","2027-02-08":"설날 연휴","2027-02-09":"설날 대체공휴일","2027-03-01":"삼일절","2027-05-03":"노동절 대체공휴일","2027-05-05":"어린이날","2027-05-13":"부처님오신날","2027-07-19":"제헌절 대체공휴일","2027-08-16":"광복절 대체공휴일","2027-09-14":"추석 연휴","2027-09-15":"추석","2027-09-16":"추석 연휴","2027-10-04":"개천절 대체공휴일","2027-10-11":"한글날 대체공휴일","2027-12-27":"성탄절 대체공휴일"}
};
function renderRecommendedHolidays(){
 const box=$("recommendedHolidayChips");if(!box)return;
 box.replaceChildren();
 const start=$("windowStart").value,end=recommendedEnd||$("windowEnd").value;
 if(!start||!end)return;
 const holidays=Object.entries(recommendedPublicHolidays).flatMap(([,dates])=>Object.entries(dates)).filter(([date])=>date>=start&&date<=end).sort((a,b)=>a[0].localeCompare(b[0]));
 if(!holidays.length){const p=document.createElement("span");p.className="hint";p.textContent="이 기간에 등록된 추천 공휴일이 없습니다.";box.append(p);return}
 for(const [date,name] of holidays){
  const button=document.createElement("button");button.type="button";button.className="secondary";
  const selected=chosenHolidays.has(date);
  button.textContent=(selected?"✓ ":"+ ")+date+" · "+name;
  button.disabled=selected;
  button.onclick=()=>{chosenHolidays.set(date,name);renderHolidays();updateEndRecommendation()};
  box.append(button);
 }
}
const chosenHolidays=new Map(),chosenSpecials=new Map(),specialExceptions=new Map();let exceptionOpenDate=null,classOptions=null;
let recommendedEnd="";
function updateEndRecommendation(){
 const start=$("windowStart").value,info=$("windowEndRecommendation"),apply=$("applyRecommendedEnd");
 recommendedEnd="";apply.hidden=true;
 if(!start){info.textContent="시작일을 선택하면 25회 수업 기준 종료일을 추천합니다.";renderRecommendedHolidays();return}
 const blocked=new Set([...chosenHolidays.keys(),...chosenSpecials.keys()]);
 const day=new Date(start+"T12:00:00");
 if(Number.isNaN(day.getTime()))return;
 let count=0;
 for(let i=0;i<366&&count<25;i++){
  const date=day.getFullYear()+"-"+String(day.getMonth()+1).padStart(2,"0")+"-"+String(day.getDate()).padStart(2,"0");
  if(day.getDay()!==0&&day.getDay()!==6&&!blocked.has(date))count++;
  if(count===25){recommendedEnd=date;break}
  day.setDate(day.getDate()+1);
 }
 if(!recommendedEnd){info.textContent="25회 수업 종료일을 계산하지 못했습니다.";return}
 const current=$("windowEnd").value;
 info.textContent="25회 수업 기준 추천 종료일: "+recommendedEnd+" (월~금, 휴무일·행사일정 제외)"+(current&&current!==recommendedEnd?" · 현재 입력한 종료일은 유지됩니다.":"");
 apply.hidden=current===recommendedEnd;renderRecommendedHolidays();
}
$("windowStart").addEventListener("change",updateEndRecommendation);
$("windowEnd").addEventListener("change",updateEndRecommendation);
$("applyRecommendedEnd").onclick=()=>{if(recommendedEnd){$("windowEnd").value=recommendedEnd;updateEndRecommendation()}};

function renderHolidays(){const box=$("holidayChips");box.replaceChildren();for(const [date,name] of [...chosenHolidays].sort((a,b)=>a[0].localeCompare(b[0]))){const btn=document.createElement("button");btn.type="button";btn.className="secondary";btn.textContent=date+" · "+name+" ×";btn.title="휴무일 삭제";btn.onclick=()=>{chosenHolidays.delete(date);renderHolidays();updateEndRecommendation()};box.append(btn)}renderRecommendedHolidays()}
$("addHoliday").onclick=()=>{const date=$("holidayPicker").value,start=$("windowStart").value,end=$("windowEnd").value;if(!date){msg("windowMessage","달력에서 휴무일을 선택해 주세요.");return}if(!start||date<start){msg("windowMessage","휴무일은 시작일 이후 날짜로 선택해 주세요.");return}chosenHolidays.set(date,$("holidayName").value.trim()||"휴무일");$("holidayPicker").value="";$("holidayName").value="";renderHolidays();updateEndRecommendation();msg("windowMessage","")};
let editingWindowId=null;
function resetWindowEditor(){editingWindowId=null;$("windowForm").reset();chosenHolidays.clear();chosenSpecials.clear();specialExceptions.clear();exceptionOpenDate=null;renderHolidays();renderSpecials();updateEndRecommendation();$("windowSubmit").textContent="기간 등록";$("cancelWindowEdit").hidden=true}
$("cancelWindowEdit").onclick=()=>{resetWindowEditor();msg("windowMessage","수정을 취소했습니다.")};
async function loadClassOptions(){if(classOptions)return classOptions;const [profiles,assignments]=await Promise.all([client.from("staff_profiles").select("user_id,display_name").eq("is_archived",false),client.from("teacher_classes").select("teacher_id,class_name")]);const names=new Map((profiles.data||[]).map(p=>[p.user_id,p.display_name]));const byClass=new Map();for(const a of assignments.data||[]){if(!names.has(a.teacher_id)||!a.class_name)continue;if(!byClass.has(a.class_name))byClass.set(a.class_name,new Set());byClass.get(a.class_name).add(names.get(a.teacher_id))}classOptions=[...byClass].map(([name,t])=>({name,teachers:[...t].join(", ")})).sort((a,b)=>a.name.localeCompare(b.name,"ko",{numeric:true}));return classOptions}
function exceptionText(list){return list.length?"제외 반 "+list.length+"개: "+list.join(", ")+" — 이 반들은 이날 평소처럼 수업하고 진도가 밀리지 않아요.":"제외 반 없음 — 모든 반 행사"}
function renderSpecials(){const box=$("specialChips");box.replaceChildren();for(const [date,name] of [...chosenSpecials].sort((a,b)=>a[0].localeCompare(b[0]))){const ex=specialExceptions.get(date)||[];const chip=document.createElement("div");chip.className="special-chip";const info=document.createElement("div");const title=document.createElement("strong");title.textContent=date+" · "+name;const note=document.createElement("p");note.className="special-exceptions"+(ex.length?"":" muted");note.textContent=exceptionText(ex);info.append(title,note);const actions=document.createElement("div");actions.className="special-actions";const pick=document.createElement("button");pick.type="button";pick.className="secondary";pick.textContent=exceptionOpenDate===date?"닫기":"제외 반 선택";pick.hidden=!!viewerOnly;pick.onclick=()=>{exceptionOpenDate=exceptionOpenDate===date?null:date;renderSpecials()};const del=document.createElement("button");del.type="button";del.className="secondary";del.textContent="삭제";del.hidden=!!viewerOnly;del.onclick=()=>{chosenSpecials.delete(date);specialExceptions.delete(date);if(exceptionOpenDate===date)exceptionOpenDate=null;renderSpecials();updateEndRecommendation()};actions.append(pick,del);chip.append(info,actions);box.append(chip);
 if(exceptionOpenDate===date){const panel=document.createElement("div");panel.className="special-exception-panel";const h=document.createElement("strong");h.textContent=date+" 행사에서 제외할 반";const hint=document.createElement("p");hint.className="hint";hint.textContent="체크한 반은 이 행사일에 평소처럼 수업합니다. 고른 뒤 아래 '수정 저장'(또는 '기간 등록')을 눌러야 저장됩니다.";const grid=document.createElement("div");grid.className="special-exception-grid";grid.textContent="반 목록을 불러오는 중…";const done=document.createElement("button");done.type="button";done.textContent="선택 완료";done.onclick=()=>{exceptionOpenDate=null;renderSpecials()};panel.append(h,hint,grid,done);box.append(panel);
  loadClassOptions().then(list=>{grid.replaceChildren();const names=[...new Set([...list.map(c=>c.name),...ex])];for(const n of names){const c=list.find(x=>x.name===n);const lab=document.createElement("label");lab.className="special-exception-option";const cb=document.createElement("input");cb.type="checkbox";cb.checked=ex.includes(n);cb.onchange=()=>{const cur=new Set(specialExceptions.get(date)||[]);if(cb.checked)cur.add(n);else cur.delete(n);const arr=[...cur].sort((a,b)=>a.localeCompare(b,"ko",{numeric:true}));if(arr.length)specialExceptions.set(date,arr);else specialExceptions.delete(date);note.className="special-exceptions"+(arr.length?"":" muted");note.textContent=exceptionText(arr)};const small=document.createElement("small");small.textContent=c?"("+c.teachers+")":"";lab.append(cb," "+n+" ",small);grid.append(lab)}if(!names.length)grid.textContent="등록된 담당 반이 없습니다."})}}}
$("addSpecial").onclick=()=>{const d=$("specialPicker").value,n=$("specialName").value.trim();if(!d||!n){msg("windowMessage","행사 날짜와 이름을 입력해 주세요.");return}chosenSpecials.set(d,n);renderSpecials();updateEndRecommendation();$("specialPicker").value="";$("specialName").value=""};
async function loadWindows(){
const {data,error}=await client.from("academy_schedule_windows").select("*").order("start_date",{ascending:false});
const box=$("windowList");box.replaceChildren();if(error){msg("windowMessage",error.message);return}
for(const w of data||[]){const row=document.createElement("div");row.className="staff window-list-row";const label=document.createElement("strong");label.textContent=w.label+" · 시작일 "+(w.start_date||"미지정")+" · 종료일 "+w.end_date+" · 휴무일 "+(w.holidays||[]).length+"일 · 행사일정 "+Object.keys(w.special_days||{}).length+"일"+(Object.keys(w.special_day_exceptions||{}).length?" (반 제외 "+Object.keys(w.special_day_exceptions||{}).length+"건)":"");const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="수정";edit.onclick=()=>{editingWindowId=w.id;$("windowLabel").value=w.label||"";$("windowStart").value=w.start_date||"";$("windowEnd").value=w.end_date||"";chosenHolidays.clear();for(const d of w.holidays||[])chosenHolidays.set(d,w.holiday_names?.[d]||"휴무일");renderHolidays();chosenSpecials.clear();specialExceptions.clear();exceptionOpenDate=null;for(const [d,n] of Object.entries(w.special_days||{}))chosenSpecials.set(d,n);for(const [d,list] of Object.entries(w.special_day_exceptions||{}))if(chosenSpecials.has(d)&&Array.isArray(list)&&list.length)specialExceptions.set(d,list);renderSpecials();updateEndRecommendation();$("windowSubmit").textContent="수정 저장";$("cancelWindowEdit").hidden=false;msg("windowMessage",w.label+" 기간을 수정 중입니다.");$("windowForm").scrollIntoView({behavior:"smooth",block:"start"})};
const del=document.createElement("button");del.type="button";del.className="secondary";del.textContent="삭제";del.onclick=async()=>{if(!confirm(w.label+" 기간을 삭제할까요?"))return;const r=await client.from("academy_schedule_windows").delete().eq("id",w.id);msg("windowMessage",r.error?r.error.message:"기간을 삭제했습니다.");if(!r.error)loadWindows()};const actions=document.createElement("div");actions.className="window-actions";actions.append(edit,del);row.append(label);if(!viewerOnly)row.append(actions);box.append(row)}
}
$("windowForm").onsubmit=async e=>{e.preventDefault();if(viewerOnly)return;const label=$("windowLabel").value.trim(),start=$("windowStart").value;const end=$("windowEnd").value;const holidays=[...chosenHolidays.keys()].sort();const holiday_names=Object.fromEntries(chosenHolidays);if(holidays.some(v=>v<start||v>end)){msg("windowMessage","선택한 휴무일이 기간 밖에 있습니다.");return;}if(end<start){msg("windowMessage","마지막 날짜는 시작일보다 빠를 수 없습니다.");return;}const special_days=Object.fromEntries(chosenSpecials);if(Object.keys(special_days).some(d=>d<start||d>end||holidays.includes(d))){msg("windowMessage","행사일정이 기간 밖이거나 휴무일과 겹칩니다.");return}const special_day_exceptions=Object.fromEntries([...specialExceptions].filter(([d,list])=>Object.hasOwn(special_days,d)&&list.length));const payload={label,start_date:start,end_date:end,holidays,holiday_names,special_days,special_day_exceptions};const wasEditing=!!editingWindowId;const r=wasEditing?await client.from("academy_schedule_windows").update(payload).eq("id",editingWindowId):await client.from("academy_schedule_windows").insert(payload);msg("windowMessage",r.error?r.error.message:wasEditing?"기간 수정이 저장됐습니다.":"기간이 등록됐습니다.");if(!r.error){resetWindowEditor();await loadWindows();await sendScheduleWindows()}};
document.querySelector('[data-pane="windows"]').addEventListener("click",loadWindows);
load().catch(e=>{console.error("Scheduler initialization failed",e)}).finally(()=>document.documentElement.classList.remove("app-booting"));
})();
