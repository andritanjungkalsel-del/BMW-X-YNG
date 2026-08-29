// GALERI SEJARAH BERHARGA DAN INDAH — TANPA SUPABASE & TANPA E2EE
// Semua data disimpan lokal di browser menggunakan IndexedDB.
// Login demo:
// Username: GALERI SEJARAH BERHARGA DAN INDAH
// Password: Sejarah123

const LOGIN_USERNAME="GALERI SEJARAH BERHARGA DAN INDAH";
const LOGIN_PASSWORD="Sejarah123";
const DB_NAME="AndriGaleriLocal";
const DB_VERSION=1;

const $=id=>document.getElementById(id);
const loginPage=$("loginPage"),galleryPage=$("galleryPage"),gallery=$("gallery"),
      countLabel=$("countLabel"),loading=$("loading"),loadingText=$("loadingText");
let editingNoteId=null,noteImageFile=null, db=null;

function setLoading(show,text="Memproses..."){
  loading.style.display=show?"grid":"none";
  loadingText.textContent=text;
}
function esc(s){
  return String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
}
function safeName(name){
  return (name||"file").replace(/[\\/:*?"<>|]+/g,"-").trim()||"file";
}
function formatBytes(n){
  if(!n) return "0 B";
  const u=["B","KB","MB","GB"],i=Math.min(Math.floor(Math.log(n)/Math.log(1024)),u.length-1);
  return (n/Math.pow(1024,i)).toFixed(i?1:0)+" "+u[i];
}
function typeIcon(t){return {image:"📷 Foto",video:"🎬 Video",audio:"🎵 Musik",file:"📁 File"}[t]||"📁 File";}
function openDB(){
  return new Promise((resolve,reject)=>{
    if(db) return resolve(db);
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=e=>{
      const d=e.target.result;
      if(!d.objectStoreNames.contains("media")){
        const s=d.createObjectStore("media",{keyPath:"id",autoIncrement:true});
        s.createIndex("uploaded","uploaded_at");
      }
      if(!d.objectStoreNames.contains("notes")){
        const s=d.createObjectStore("notes",{keyPath:"id",autoIncrement:true});
        s.createIndex("updated","updated_at");
      }
    };
    req.onsuccess=()=>{db=req.result;resolve(db)};
    req.onerror=()=>reject(req.error);
  });
}
function tx(store,mode="readonly"){
  return db.transaction(store,mode).objectStore(store);
}
function addRecord(store,value){
  return new Promise((resolve,reject)=>{
    const r=tx(store,"readwrite").add(value);
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
}
function putRecord(store,value){
  return new Promise((resolve,reject)=>{
    const r=tx(store,"readwrite").put(value);
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
}
function getAll(store){
  return new Promise((resolve,reject)=>{
    const r=tx(store).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);
  });
}
function getOne(store,id){
  return new Promise((resolve,reject)=>{
    const r=tx(store).get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
}
function deleteRecord(store,id){
  return new Promise((resolve,reject)=>{
    const r=tx(store,"readwrite").delete(id);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);
  });
}
function blobUrl(blob){return URL.createObjectURL(blob);}

$("togglePassword").onclick=()=>{
  const p=$("password");p.type=p.type==="password"?"text":"password";
};

$("loginForm").onsubmit=async e=>{
  e.preventDefault();
  const u=$("email").value.trim(),p=$("password").value;
  if(u!==LOGIN_USERNAME || p!==LOGIN_PASSWORD){
    $("errorMessage").style.display="block"; return;
  }
  $("errorMessage").style.display="none";
  try{
    setLoading(true,"Membuka galeri...");
    await openDB();
    localStorage.setItem("andri_login","1");
    loginPage.style.display="none";
    galleryPage.style.display="block";
    await loadAll();
  }catch(err){
    console.error(err); alert("Gagal membuka penyimpanan browser.");
  }finally{setLoading(false);}
};

$("logoutBtn").onclick=()=>{
  localStorage.removeItem("andri_login");
  galleryPage.style.display="none";
  loginPage.style.display="grid";
  $("password").value="";
};

async function addFiles(files,type){
  if(!localStorage.getItem("andri_login")){alert("Silakan masuk terlebih dahulu.");return;}
  for(const file of files){
    const title=prompt(`Nama/judul ${type==="audio"?"musik":type==="file"?"file":type}:`,
      file.name.replace(/\.[^/.]+$/,""));
    if(title===null) continue;
    try{
      setLoading(true,`Menyimpan ${file.name}...`);
      const id=await addRecord("media",{
        title:title.trim()||file.name,
        name:file.name,
        type,
        mime:file.type||"application/octet-stream",
        size:file.size,
        blob:file,
        uploaded_at:new Date().toISOString()
      });
    }catch(err){
      console.error(err);alert("Upload gagal: "+err.message);
    }
  }
  setLoading(false); await loadGallery();
}
$("photoInput").onchange=e=>{addFiles([...e.target.files],"image");e.target.value="";}
$("videoInput").onchange=e=>{addFiles([...e.target.files],"video");e.target.value="";}
$("musicInput").onchange=e=>{addFiles([...e.target.files],"audio");e.target.value="";}
$("fileInput").onchange=e=>{addFiles([...e.target.files],"file");e.target.value="";}

async function loadGallery(){
  const items=(await getAll("media")).sort((a,b)=>new Date(b.uploaded_at)-new Date(a.uploaded_at));
  gallery.innerHTML="";countLabel.textContent=`${items.length} item`;
  if(!items.length){
    gallery.innerHTML='<div class="empty"><strong>Belum ada file</strong>Tambahkan foto, video, musik, atau file.</div>';return;
  }
  for(const item of items){
    const card=document.createElement("article");card.className="card";
    const media=document.createElement("div");media.className="media";
    const info=document.createElement("div");info.className="info";
    const name=document.createElement("div");name.className="name";name.textContent=item.title;
    const meta=document.createElement("div");meta.className="meta";
    meta.textContent=typeIcon(item.type)+" • "+formatBytes(item.size)+" • "+new Date(item.uploaded_at).toLocaleString("id-ID");
    info.append(name,meta);
    const actions=document.createElement("div");actions.className="actions";
    const dl=document.createElement("button");dl.className="download";dl.textContent="⬇ Simpan";
    dl.onclick=()=>saveBlob(item.blob,item.name,item.mime);
    const del=document.createElement("button");del.textContent="🗑 Hapus";
    del.onclick=async()=>{if(confirm("Hapus file ini?")){await deleteRecord("media",item.id);await loadGallery();}};
    actions.append(dl,del);card.append(media,info,actions);gallery.appendChild(card);
    renderMedia(media,item);
  }
}
function renderMedia(el,item){
  el.innerHTML="";
  const url=blobUrl(item.blob);
  if(item.type==="image"){
    const img=document.createElement("img");img.src=url;img.alt=item.title;el.append(img);
  }else if(item.type==="video"){
    const v=document.createElement("video");v.controls=true;v.preload="metadata";v.src=url;el.append(v);
  }else if(item.type==="audio"){
    const box=document.createElement("div");box.className="audio-box";box.innerHTML="🎵";
    const a=document.createElement("audio");a.controls=true;a.src=url;box.append(a);el.append(box);
  }else{
    el.innerHTML='<div class="file-box">📁<br><span>FILE</span></div>';
  }
}
function saveBlob(blob,name,mime){
  const a=document.createElement("a"),url=blobUrl(blob);
  a.href=url;a.download=safeName(name||"file");document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

const galleryTab=$("galleryTab"),notesTab=$("notesTab"),
      gallerySection=$("gallerySection"),notesSection=$("notesSection"),
      noteEditor=$("noteEditor"),notesList=$("notesList");

galleryTab.onclick=()=>{
  galleryTab.classList.add("active");notesTab.classList.remove("active");
  gallerySection.style.display="block";notesSection.style.display="none";
};
notesTab.onclick=()=>{
  notesTab.classList.add("active");galleryTab.classList.remove("active");
  gallerySection.style.display="none";notesSection.style.display="block";loadNotes();
};
$("newNoteBtn").onclick=()=>{
  editingNoteId=null;noteImageFile=null;$("noteTitle").value="";$("noteText").value="";
  $("noteImageInput").value="";$("noteImagePreview").innerHTML="";
  noteEditor.style.display="block";$("noteText").focus();
};
$("cancelNoteBtn").onclick=()=>{
  noteEditor.style.display="none";editingNoteId=null;noteImageFile=null;
};
$("noteImageInput").onchange=e=>{
  noteImageFile=e.target.files[0]||null;const p=$("noteImagePreview");p.innerHTML="";
  if(noteImageFile){const img=document.createElement("img");img.src=blobUrl(noteImageFile);p.append(img);}
};

async function saveNote(){
  const title=$("noteTitle").value.trim()||"Catatan Tanpa Judul";
  const text=$("noteText").value.trim();
  if(!text){alert("Isi catatan terlebih dahulu.");return;}
  try{
    setLoading(true,"Menyimpan catatan...");
    const now=new Date().toISOString();
    let image=null;
    if(noteImageFile){
      if(noteImageFile.size>50*1024*1024)throw new Error("Gambar lebih dari 50 MB.");
      image={blob:noteImageFile,name:noteImageFile.name,mime:noteImageFile.type||"image/*"};
    }
    if(editingNoteId){
      const old=await getOne("notes",editingNoteId);
      await putRecord("notes",{...old,title,text,image:image||old.image,updated_at:now});
    }else{
      await addRecord("notes",{title,text,image,updated_at:now});
    }
    noteEditor.style.display="none";editingNoteId=null;noteImageFile=null;
    await loadNotes();
  }catch(err){console.error(err);alert("Catatan gagal disimpan: "+err.message);}
  finally{setLoading(false);}
}
$("saveNoteBtn").onclick=saveNote;

async function loadNotes(){
  const notes=(await getAll("notes")).sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at));
  notesList.innerHTML="";
  if(!notes.length){
    notesList.innerHTML='<div class="no-notes">📝<br><br>Belum ada catatan.<br>Tekan “Catatan Baru”.</div>';return;
  }
  for(const n of notes){
    const card=document.createElement("article");card.className="note-card";
    if(n.image?.blob){
      const img=document.createElement("img");img.className="note-img";img.src=blobUrl(n.image.blob);img.alt=n.title;card.append(img);
    }
    const title=document.createElement("div");title.className="note-title";title.textContent=n.title;
    const body=document.createElement("div");body.className="note-body";body.textContent=n.text;
    const time=document.createElement("div");time.className="note-time";time.textContent="🕐 "+new Date(n.updated_at).toLocaleString("id-ID");
    const actions=document.createElement("div");actions.className="note-actions";
    const edit=document.createElement("button");edit.textContent="✏️ Edit";edit.onclick=()=>editNote(n);
    const del=document.createElement("button");del.textContent="🗑️ Hapus";
    del.onclick=async()=>{if(confirm("Hapus catatan ini?")){await deleteRecord("notes",n.id);await loadNotes();}};
    actions.append(edit,del);card.append(title,body,time,actions);notesList.append(card);
  }
}
async function editNote(n){
  editingNoteId=n.id;noteImageFile=null;
  $("noteTitle").value=n.title;$("noteText").value=n.text;
  $("noteImageInput").value="";$("noteImagePreview").innerHTML="";
  noteEditor.style.display="block";$("noteText").focus();
}

function updateClock(){
  $("clock").textContent=new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
}
setInterval(updateClock,1000);updateClock();

window.addEventListener("load",async()=>{
  try{
    await openDB();
    if(localStorage.getItem("andri_login")==="1"){
      loginPage.style.display="none";galleryPage.style.display="block";await loadAll();
    }
  }catch(e){console.error(e);}
});
async function loadAll(){await loadGallery();}
