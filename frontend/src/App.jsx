import { useState, useEffect, useRef, createContext, useContext } from "react";

/* ══════════════════════════════════════════════════════════════════════
   API
══════════════════════════════════════════════════════════════════════ */
const API = "http://localhost:5000/api";
async function apiFetch(path, opts = {}) {
  const token = localStorage.getItem("king_token");
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}), ...opts.headers },
    ...opts,
  });
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || "Ikibazo"); }
  return res.json();
}

/* ══════════════════════════════════════════════════════════════════════
   CONTEXT
══════════════════════════════════════════════════════════════════════ */
const Ctx = createContext(null);
const useApp = () => useContext(Ctx);

/* ══════════════════════════════════════════════════════════════════════
   DEMO DATA
══════════════════════════════════════════════════════════════════════ */
const DEMO_VIDEOS = [
  { id:1, username:"mugabo_rw", display_name:"Mugabo Eric", is_verified:true,
    title:"Nshaka kubabwira inkuru nziza! 🔥", description:"Ibyo bikubahaza. #Rwanda #King",
    video_url:"https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    like_count:1240, comment_count:89, view_count:12500, liked_by_me:false, saved_by_me:false,
    created_at:new Date(Date.now()-3600000).toISOString(), isDemo:true },
  { id:2, username:"amina_ks", display_name:"Amina Keza", is_verified:false,
    title:"Inyigisho z'ubuzima 💚", description:"Buri munsi uratanga amahirwe. #Health",
    video_url:"https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    like_count:876, comment_count:34, view_count:8900, liked_by_me:false, saved_by_me:false,
    created_at:new Date(Date.now()-7200000).toISOString(), isDemo:true },
  { id:3, username:"kigali_vibes", display_name:"Kigali Vibes", is_verified:true,
    title:"Kigali yanjye 🌆✨", description:"Umuji mwiza. #Kigali #Africa",
    video_url:"https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    like_count:3401, comment_count:212, view_count:45000, liked_by_me:false, saved_by_me:false,
    created_at:new Date(Date.now()-86400000).toISOString(), isDemo:true },
  { id:4, username:"inzozi_media", display_name:"Inzozi Media", is_verified:true,
    title:"Ibihe byiza biri imbere 🌅", description:"Komeza gutekereza neza. #Motivation",
    video_url:"https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    like_count:520, comment_count:18, view_count:3200, liked_by_me:false, saved_by_me:false,
    created_at:new Date(Date.now()-172800000).toISOString(), isDemo:true },
];

const DEMO_USERS = [
  { id:10, username:"mugabo_rw",    display_name:"Mugabo Eric",  is_verified:true,  follower_count:12400, following_count:230, bio:"Content creator 🇷🇼 | Kigali" },
  { id:11, username:"amina_ks",     display_name:"Amina Keza",   is_verified:false, follower_count:3200,  following_count:180, bio:"Health & wellness | Musanze 💚" },
  { id:12, username:"kigali_vibes", display_name:"Kigali Vibes", is_verified:true,  follower_count:89000, following_count:50,  bio:"Showcasing the best of Kigali 🌆" },
  { id:13, username:"inzozi_media", display_name:"Inzozi Media", is_verified:true,  follower_count:5600,  following_count:320, bio:"Media production Rwanda 🎬" },
  { id:14, username:"claire_rw",    display_name:"Claire Uwase", is_verified:false, follower_count:890,   following_count:410, bio:"Student | Huye 📚" },
];

/* in-memory state */
let LOCAL_VIDEOS = [];
let FOLLOWS      = new Set();
let DM_THREADS   = {}; /* { username: [{id,from,text,ts}] } */

/* ══════════════════════════════════════════════════════════════════════
   DESIGN TOKENS
══════════════════════════════════════════════════════════════════════ */
const T = {
  bg:"#08080c", surface:"#0f0f16", card:"#13131a", lift:"#1a1a24",
  border:"#21212e", accent:"#FF2D55", gold:"#FF9500", purple:"#BF5AF2",
  text:"#f2f2f7", sub:"#8e8ea0", muted:"#2a2a38",
};
const GRAD     = `linear-gradient(135deg, ${T.accent} 0%, ${T.gold} 100%)`;
const GRAD_ALT = `linear-gradient(135deg, ${T.purple}, ${T.accent})`;
const GLOW     = `0 6px 28px rgba(255,45,85,.4)`;
const GLOW_SM  = `0 3px 14px rgba(255,45,85,.25)`;

/* ══════════════════════════════════════════════════════════════════════
   UTILS
══════════════════════════════════════════════════════════════════════ */
const fmt = n => n>=1e6?(n/1e6).toFixed(1)+"M":n>=1000?(n/1000).toFixed(1)+"K":String(n||0);
const ago = d => {
  const s=Math.floor((Date.now()-new Date(d))/1000);
  if(s<60)return`${s}s`;if(s<3600)return`${Math.floor(s/60)}m`;
  if(s<86400)return`${Math.floor(s/3600)}h`;return`${Math.floor(s/86400)}d`;
};

/* ══════════════════════════════════════════════════════════════════════
   UI PRIMITIVES
══════════════════════════════════════════════════════════════════════ */
function Avatar({ name="?", size=42, ring=false, verified=false, onClick }) {
  const hue=(name.charCodeAt(0)||65)*13%360;
  return (
    <div onClick={onClick} style={{ position:"relative", flexShrink:0, cursor:onClick?"pointer":"default" }}>
      <div style={{
        width:size, height:size, borderRadius:"50%",
        background:`linear-gradient(145deg,hsl(${hue},60%,38%),hsl(${(hue+60)%360},55%,22%))`,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:size*.4, fontWeight:900, color:"#fff", userSelect:"none",
        border:ring?`2.5px solid ${T.accent}`:`2px solid rgba(255,255,255,.07)`,
        boxShadow:ring?`0 0 0 4px rgba(255,45,85,.18)`:undefined,
        transition:"all .2s",
      }}>
        {(name[0]||"?").toUpperCase()}
      </div>
      {verified&&(
        <div style={{ position:"absolute", bottom:-2, right:-2, width:size*.36, height:size*.36,
          borderRadius:"50%", background:GRAD, border:`2px solid ${T.bg}`,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:size*.18, color:"#fff" }}>✓</div>
      )}
    </div>
  );
}

const IBase = {
  width:"100%", background:T.surface, border:`1.5px solid ${T.border}`,
  borderRadius:14, padding:"13px 16px", color:T.text, fontSize:14,
  marginBottom:12, outline:"none", boxSizing:"border-box", fontFamily:"inherit",
  transition:"border .2s, box-shadow .2s",
};
function KInput({ style, ...p }) {
  const [f,sf]=useState(false);
  return <input {...p} onFocus={()=>sf(true)} onBlur={()=>sf(false)}
    style={{...IBase,...style, border:`1.5px solid ${f?T.accent:T.border}`,
      boxShadow:f?`0 0 0 4px rgba(255,45,85,.1)`:undefined}}/>;
}
function KTextarea({ style, ...p }) {
  const [f,sf]=useState(false);
  return <textarea {...p} onFocus={()=>sf(true)} onBlur={()=>sf(false)}
    style={{...IBase,resize:"none",...style, border:`1.5px solid ${f?T.accent:T.border}`,
      boxShadow:f?`0 0 0 4px rgba(255,45,85,.1)`:undefined}}/>;
}

function Blank({ icon, text }) {
  return (
    <div style={{textAlign:"center",paddingTop:60,color:T.sub}}>
      <div style={{fontSize:48,marginBottom:14}}>{icon}</div>
      <div style={{fontSize:14}}>{text}</div>
    </div>
  );
}

function Btn({ children, onClick, v="primary", sm, full, disabled, style:s={} }) {
  const pad=sm?"8px 16px":"12px 22px", fs=sm?12:14;
  const vs={
    primary:{background:GRAD,color:"#fff",boxShadow:disabled?"none":GLOW_SM},
    ghost:{background:T.lift,color:T.text,border:`1px solid ${T.border}`},
    outline:{background:"transparent",color:T.accent,border:`1.5px solid ${T.accent}`},
    danger:{background:"rgba(255,45,85,.12)",color:T.accent,border:`1px solid rgba(255,45,85,.3)`},
    success:{background:"rgba(52,199,89,.12)",color:"#34C759",border:`1px solid rgba(52,199,89,.3)`},
  };
  return (
    <button onClick={disabled?undefined:onClick} style={{
      border:"none", borderRadius:14, fontWeight:800, cursor:disabled?"default":"pointer",
      fontFamily:"inherit", transition:"all .18s", userSelect:"none",
      padding:pad, fontSize:fs, opacity:disabled?.4:1, width:full?"100%":undefined,
      ...vs[v], ...s,
    }}>{children}</button>
  );
}

function Pill({ children, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      border:"none", borderRadius:30, padding:"8px 18px", fontSize:13,
      fontWeight:700, cursor:"pointer", fontFamily:"inherit", transition:"all .2s",
      background:active?GRAD:T.lift, color:active?"#fff":T.sub,
      boxShadow:active?GLOW_SM:"none",
    }}>{children}</button>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   WATERMARK INTRO — shows 3 seconds before every video
══════════════════════════════════════════════════════════════════════ */
function KingWatermark({ onDone }) {
  const [show, setShow] = useState(false);
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setShow(true),  100);
    const t2 = setTimeout(() => setFade(true),  2400);
    const t3 = setTimeout(() => onDone(),        3200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  return (
    <div style={{
      position:"absolute", inset:0, zIndex:50,
      background:`radial-gradient(ellipse at center, #1a0a12 0%, ${T.bg} 70%)`,
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      opacity: fade ? 0 : 1, transition:"opacity .7s ease",
    }}>
      {/* animated background rings */}
      {[280,400,520,660].map((s,i) => (
        <div key={i} style={{
          position:"absolute", top:"50%", left:"50%",
          width:s, height:s, borderRadius:"50%",
          border:`1px solid rgba(255,45,85,${0.18 - i*0.03})`,
          transform:"translate(-50%,-50%)",
          animation:`ringPulse ${2+i*.4}s ease-in-out infinite`,
          animationDelay:`${i*.25}s`,
        }}/>
      ))}

      {/* shine streak */}
      <div style={{
        position:"absolute", top:"-20%", left:"-10%", width:"120%", height:"40px",
        background:"linear-gradient(90deg,transparent,rgba(255,149,0,.12),transparent)",
        transform:"rotate(-20deg)",
        animation:"shine 3s ease-in-out infinite",
      }}/>

      {/* main logo */}
      <div style={{
        textAlign:"center", zIndex:1,
        transform: show ? "translateY(0) scale(1)" : "translateY(30px) scale(.85)",
        opacity: show ? 1 : 0,
        transition:"all .65s cubic-bezier(.34,1.56,.64,1)",
      }}>
        {/* Crown */}
        <div style={{
          fontSize:58, marginBottom:6, lineHeight:1,
          filter:`drop-shadow(0 0 24px ${T.gold})`,
          animation:"crownFloat 2.5s ease-in-out infinite",
        }}>👑</div>

        {/* KING */}
        <div style={{
          fontSize:52, fontWeight:900, letterSpacing:10,
          fontFamily:"'Syne',sans-serif",
          background:GRAD, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
          lineHeight:1, marginBottom:2,
        }}>KING</div>

        {/* divider line */}
        <div style={{
          width:160, height:1.5, margin:"10px auto",
          background:GRAD, borderRadius:2,
          boxShadow:`0 0 12px rgba(255,149,0,.5)`,
        }}/>

        {/* DESIGN CO.LTD */}
        <div style={{
          fontSize:11, fontWeight:700, letterSpacing:6,
          color:"rgba(255,149,0,.85)", fontFamily:"'Syne',sans-serif",
          textTransform:"uppercase",
        }}>DESIGN CO.LTD</div>
      </div>

      {/* bottom progress bar */}
      <div style={{
        position:"absolute", bottom:0, left:0, right:0, height:2,
        background:T.muted, overflow:"hidden",
      }}>
        <div style={{
          height:"100%", background:GRAD, borderRadius:2,
          animation:"progress 3s linear forwards",
        }}/>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   VIDEO PLAYER
══════════════════════════════════════════════════════════════════════ */
function Player({ src, active }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted,   setMuted]   = useState(true);
  const [ready,   setReady]   = useState(false);
  const [err,     setErr]     = useState(false);

  useEffect(() => {
    const v = ref.current; if (!v || err) return;
    if (active) { v.currentTime=0; const p=v.play(); p?.then(()=>setPlaying(true)).catch(()=>{}); }
    else { v.pause(); setPlaying(false); }
  }, [active, err]);

  const tap = () => {
    const v=ref.current; if(!v||err) return;
    if(v.paused){const p=v.play();p?.then(()=>setPlaying(true)).catch(()=>{});}
    else{v.pause();setPlaying(false);}
  };

  return (
    <div style={{position:"relative",width:"100%",height:"100%"}} onClick={tap}>
      <video key={src} ref={ref} src={src} loop muted playsInline preload="auto"
        style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}
        onCanPlay={()=>setReady(true)} onPlaying={()=>{setReady(true);setPlaying(true);}}
        onPause={()=>setPlaying(false)} onError={()=>setErr(true)} onWaiting={()=>setReady(false)}/>

      {!ready&&!err&&(
        <div style={{position:"absolute",inset:0,background:T.bg,
          display:"flex",alignItems:"center",justifyContent:"center"}}>
          <div style={{width:44,height:44,borderRadius:"50%",
            border:`3px solid ${T.muted}`,borderTopColor:T.accent,
            animation:"spin .7s linear infinite"}}/>
        </div>
      )}

      {err&&(
        <div style={{position:"absolute",inset:0,background:T.bg,
          display:"flex",flexDirection:"column",alignItems:"center",
          justifyContent:"center",gap:12}}>
          <div style={{fontSize:44}}>🎬</div>
          <div style={{color:T.sub,fontSize:13}}>Video ntishobora gukinishwa</div>
          <Btn sm onClick={e=>{e.stopPropagation();setErr(false);setReady(false);
            ref.current?.load();ref.current?.play().catch(()=>{}); }}>↺ Ongera</Btn>
        </div>
      )}

      {ready&&!playing&&!err&&(
        <div style={{position:"absolute",inset:0,
          display:"flex",alignItems:"center",justifyContent:"center",
          background:"rgba(0,0,0,.18)"}}>
          <div style={{width:68,height:68,borderRadius:"50%",
            background:"rgba(0,0,0,.72)",backdropFilter:"blur(8px)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:26}}>▶</div>
        </div>
      )}

      {/* mute btn */}
      <button onClick={e=>{e.stopPropagation();const v=ref.current;
        if(!v)return;v.muted=!v.muted;setMuted(v.muted);}}
        style={{position:"absolute",bottom:110,right:12,
          background:"rgba(0,0,0,.65)",backdropFilter:"blur(8px)",
          border:"1px solid rgba(255,255,255,.1)",borderRadius:"50%",
          width:38,height:38,color:"#fff",fontSize:15,cursor:"pointer",
          display:"flex",alignItems:"center",justifyContent:"center",zIndex:5}}>
        {muted?"🔇":"🔊"}
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   COMMENTS SHEET
══════════════════════════════════════════════════════════════════════ */
function CommentsSheet({ videoId, onClose }) {
  const { user, openAuth } = useApp();
  const [list, setList] = useState([]);
  const [txt,  setTxt]  = useState("");
  const endRef = useRef(null);

  useEffect(()=>{
    apiFetch(`/videos/${videoId}/comments`).then(setList).catch(()=>setList([]));
  },[videoId]);

  const send = () => {
    if(!txt.trim()) return;
    if(!user) return openAuth();
    const c={id:Date.now(),body:txt,username:user.username,created_at:new Date().toISOString()};
    setList(p=>[...p,c]); setTxt("");
    setTimeout(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),60);
    apiFetch(`/videos/${videoId}/comments`,{method:"POST",body:JSON.stringify({body:txt})}).catch(()=>{});
  };

  return (
    <div style={{position:"absolute",inset:0,zIndex:30}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{
        position:"absolute",bottom:0,left:0,right:0,height:"72%",
        background:T.card,borderTopLeftRadius:26,borderTopRightRadius:26,
        display:"flex",flexDirection:"column",
        boxShadow:"0 -16px 60px rgba(0,0,0,.8)",
        animation:"sheetUp .28s cubic-bezier(.34,1.2,.64,1)",
      }}>
        <div style={{padding:"12px 0 4px",display:"flex",justifyContent:"center"}}>
          <div style={{width:38,height:4,borderRadius:2,background:T.muted}}/>
        </div>
        <div style={{padding:"4px 20px 14px",display:"flex",
          justifyContent:"space-between",alignItems:"center",
          borderBottom:`1px solid ${T.border}`}}>
          <span style={{color:T.text,fontWeight:800,fontSize:16}}>
            💬 Ibitekerezo ({list.length})
          </span>
          <button onClick={onClose} style={{background:"none",border:"none",
            color:T.sub,fontSize:22,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"14px 18px"}}>
          {list.length===0
            ? <div style={{textAlign:"center",paddingTop:44,color:T.sub,fontSize:14}}>
                Nta bitekerezo. Ube wa mbere! 👇
              </div>
            : list.map(c=>(
              <div key={c.id} style={{display:"flex",gap:10,marginBottom:16}}>
                <Avatar name={c.username} size={34}/>
                <div style={{background:T.surface,borderRadius:"4px 16px 16px 16px",
                  padding:"10px 14px",flex:1}}>
                  <div style={{color:T.accent,fontWeight:700,fontSize:12,marginBottom:3}}>
                    @{c.username}
                  </div>
                  <div style={{color:T.text,fontSize:14,lineHeight:1.5}}>{c.body}</div>
                  <div style={{color:T.sub,fontSize:10,marginTop:4}}>{ago(c.created_at)}</div>
                </div>
              </div>
            ))
          }
          <div ref={endRef}/>
        </div>
        <div style={{padding:"10px 16px 22px",borderTop:`1px solid ${T.border}`,
          display:"flex",gap:8,alignItems:"center"}}>
          {user&&<Avatar name={user.username} size={32}/>}
          <input value={txt} onChange={e=>setTxt(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&send()}
            placeholder={user?"Andika igitekerezo…":"Injira ngo utange igitekerezo"}
            style={{flex:1,...IBase,marginBottom:0,borderRadius:30,padding:"10px 16px",fontSize:13}}/>
          <button onClick={send} disabled={!txt.trim()} style={{
            background:txt.trim()?GRAD:"rgba(255,255,255,.06)",
            border:"none",borderRadius:"50%",width:42,height:42,
            color:"#fff",fontWeight:800,cursor:txt.trim()?"pointer":"default",
            fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",
            transition:"all .2s",boxShadow:txt.trim()?GLOW_SM:"none",
          }}>→</button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   ACTION BUTTON
══════════════════════════════════════════════════════════════════════ */
function ActBtn({ icon, count, onClick, active }) {
  return (
    <button onClick={onClick} style={{background:"none",border:"none",cursor:"pointer",
      display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
      <div style={{
        width:46,height:46,borderRadius:"50%",
        background:active?"rgba(255,45,85,.22)":"rgba(0,0,0,.62)",
        backdropFilter:"blur(10px)",
        border:active?`1.5px solid ${T.accent}`:`1px solid rgba(255,255,255,.1)`,
        display:"flex",alignItems:"center",justifyContent:"center",
        fontSize:20,transition:"all .18s",
        boxShadow:active?GLOW_SM:"none",
        transform:active?"scale(1.08)":"scale(1)",
      }}>{icon}</div>
      {count!==undefined&&count!==""&&(
        <span style={{color:"rgba(255,255,255,.9)",fontSize:10,fontWeight:700,
          textShadow:"0 1px 4px rgba(0,0,0,.8)"}}>{count}</span>
      )}
    </button>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   VIDEO CARD
══════════════════════════════════════════════════════════════════════ */
function VideoCard({ v: init, active, onDelete }) {
  const { user, openAuth, setDMTarget, setTab } = useApp();
  const [v, setV]          = useState(init);
  const [showCmt, setCmt]  = useState(false);
  const [showMenu, setMenu]= useState(false);
  const [confirmDel, setCfm]= useState(false);
  const [showWm, setShowWm]= useState(true);  /* watermark before video */
  const isOwner = user?.username === v.username;

  /* reset watermark when video changes */
  useEffect(()=>{ setShowWm(true); },[v.id]);

  const like = e => {
    e.stopPropagation();
    if(!user) return openAuth();
    setV(x=>({...x,liked_by_me:!x.liked_by_me,
      like_count:x.like_count+(!x.liked_by_me?1:-1)}));
    apiFetch(`/videos/${v.id}/like`,{method:"POST"}).catch(()=>{});
  };
  const save = e => {
    e.stopPropagation();
    if(!user) return openAuth();
    setV(x=>({...x,saved_by_me:!x.saved_by_me}));
  };

  return (
    <div style={{position:"relative",width:"100%",height:"100%",
      background:T.bg,overflow:"hidden"}}>

      {/* ── KING watermark intro (3 seconds) ── */}
      {showWm && <KingWatermark onDone={()=>setShowWm(false)}/>}

      {/* ── video player (behind watermark) ── */}
      {!showWm && <Player src={v.video_url} active={active}/>}

      {/* gradient overlay */}
      <div style={{position:"absolute",inset:0,pointerEvents:"none",
        background:"linear-gradient(to top,rgba(0,0,0,.88) 0%,transparent 42%,transparent 78%,rgba(0,0,0,.38) 100%)"}}/>

      {/* ── small persistent watermark corner ── */}
      {!showWm && (
        <div style={{position:"absolute",top:56,left:14,
          background:"rgba(0,0,0,.45)",backdropFilter:"blur(6px)",
          borderRadius:20,padding:"3px 10px",
          border:"1px solid rgba(255,149,0,.25)",
          display:"flex",alignItems:"center",gap:5}}>
          <span style={{fontSize:11}}>👑</span>
          <span style={{fontSize:9,fontWeight:800,letterSpacing:1.5,
            background:GRAD,WebkitBackgroundClip:"text",
            WebkitTextFillColor:"transparent"}}>KING DESIGN CO.LTD</span>
        </div>
      )}

      {/* ── bottom info ── */}
      <div style={{position:"absolute",bottom:0,left:0,right:58,
        padding:"14px 16px 22px",pointerEvents:"none"}}>

        {/* user row */}
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
          <Avatar name={v.username} size={40} ring verified={v.is_verified}/>
          <div>
            <div style={{color:"#fff",fontWeight:800,fontSize:15,
              display:"flex",alignItems:"center",gap:6}}>
              @{v.username}
              {v.isLocal&&(
                <span style={{background:GRAD,color:"#fff",fontSize:9,
                  padding:"2px 8px",borderRadius:20,fontWeight:900}}>NEW</span>
              )}
            </div>
            <div style={{color:"rgba(255,255,255,.5)",fontSize:11,marginTop:1}}>
              {ago(v.created_at)}
            </div>
          </div>
        </div>

        {v.title&&(
          <div style={{color:"#fff",fontWeight:700,fontSize:14,
            marginBottom:4,lineHeight:1.4}}>
            {v.title}
          </div>
        )}
        {v.description&&(
          <div style={{color:"rgba(255,255,255,.7)",fontSize:12,lineHeight:1.6,
            overflow:"hidden",display:"-webkit-box",
            WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>
            {v.description}
          </div>
        )}

        {/* stats pill */}
        <div style={{display:"inline-flex",alignItems:"center",gap:6,
          background:"rgba(255,255,255,.08)",backdropFilter:"blur(8px)",
          borderRadius:20,padding:"4px 12px",marginTop:8}}>
          <span style={{fontSize:11}}>👁</span>
          <span style={{color:"rgba(255,255,255,.8)",fontSize:11,fontWeight:600}}>
            {fmt(v.view_count)}
          </span>
        </div>
      </div>

      {/* ── right action bar ── */}
      <div style={{position:"absolute",right:10,bottom:78,
        display:"flex",flexDirection:"column",alignItems:"center",gap:18}}>

        <ActBtn icon={v.liked_by_me?"❤️":"🤍"} count={fmt(v.like_count)}
          active={v.liked_by_me} onClick={like}/>

        <ActBtn icon="💬" count={fmt(v.comment_count)}
          onClick={e=>{e.stopPropagation();setCmt(true);}}/>

        {/* DM author */}
        <ActBtn icon="✉️" count="DM"
          onClick={e=>{e.stopPropagation();
            if(!user) return openAuth();
            if(user.username===v.username) return;
            setDMTarget({username:v.username,display_name:v.display_name});
            setTab("messages");
          }}/>

        <ActBtn icon={v.saved_by_me?"🔖":"📌"} count="Bika"
          active={v.saved_by_me} onClick={save}/>

        {/* More menu */}
        <ActBtn icon="⋯" count="" onClick={e=>{e.stopPropagation();setMenu(m=>!m);}}/>
      </div>

      {/* ── dropdown menu ── */}
      {showMenu&&(
        <div onClick={e=>e.stopPropagation()} style={{
          position:"absolute",right:62,bottom:78,
          background:T.card,border:`1px solid ${T.border}`,
          borderRadius:18,overflow:"hidden",minWidth:168,
          boxShadow:"0 8px 40px rgba(0,0,0,.85)",
          animation:"fadeIn .15s ease",zIndex:20,
        }}>
          {isOwner&&(
            <MenuRow icon="🗑" label="Siba video yawe" color={T.accent}
              onClick={()=>{setMenu(false);setCfm(true);}}/>
          )}
          <MenuRow icon="👤" label="Reba profil" onClick={()=>setMenu(false)}/>
          <MenuRow icon="🔗" label="Kopiyo link"
            onClick={()=>{navigator.clipboard?.writeText(window.location.href);setMenu(false);}}/>
          <MenuRow icon="🚩" label="Raporo" color={T.sub} onClick={()=>setMenu(false)}/>
        </div>
      )}

      {/* ── delete confirm ── */}
      {confirmDel&&(
        <div onClick={e=>e.stopPropagation()} style={{
          position:"absolute",inset:0,background:"rgba(0,0,0,.88)",
          display:"flex",alignItems:"center",justifyContent:"center",
          zIndex:40,backdropFilter:"blur(10px)",
        }}>
          <div style={{background:T.card,border:`1px solid ${T.border}`,
            borderRadius:24,padding:"32px 28px",maxWidth:300,width:"90%",
            textAlign:"center",boxShadow:"0 24px 80px rgba(0,0,0,.9)",
            animation:"modalIn .25s cubic-bezier(.34,1.56,.64,1)"}}>
            <div style={{fontSize:54,marginBottom:14}}>🗑️</div>
            <div style={{color:T.text,fontWeight:900,fontSize:20,marginBottom:10}}>
              Siba video?
            </div>
            <div style={{color:T.sub,fontSize:13,marginBottom:26,lineHeight:1.7}}>
              Video yawe izasibwa burundu. Iyi ni igikorwa kidasubizwaho.
            </div>
            <div style={{display:"flex",gap:10}}>
              <Btn v="ghost" full onClick={()=>setCfm(false)}>Reka</Btn>
              <Btn v="danger" full onClick={()=>{onDelete(v.id);setCfm(false);}}>🗑 Siba</Btn>
            </div>
          </div>
        </div>
      )}

      {showCmt&&<CommentsSheet videoId={v.id} onClose={()=>setCmt(false)}/>}
    </div>
  );
}

function MenuRow({ icon, label, color, onClick }) {
  return (
    <button onClick={onClick} style={{
      display:"flex",alignItems:"center",gap:12,width:"100%",
      padding:"13px 18px",background:"none",border:"none",
      color:color||T.text,fontSize:14,fontWeight:600,cursor:"pointer",
      fontFamily:"inherit",borderBottom:`1px solid ${T.border}`,
      transition:"background .15s",
    }}
      onMouseEnter={e=>e.currentTarget.style.background=T.lift}
      onMouseLeave={e=>e.currentTarget.style.background="none"}>
      <span style={{fontSize:17}}>{icon}</span>{label}
    </button>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   FEED PAGE
══════════════════════════════════════════════════════════════════════ */
function FeedPage({ refresh }) {
  const { openAuth } = useApp();
  const [videos, setVideos] = useState([...LOCAL_VIDEOS,...DEMO_VIDEOS]);
  const [cur,    setCur]    = useState(0);
  const touchY  = useRef(0);
  const lastW   = useRef(0);

  useEffect(()=>{
    setVideos([...LOCAL_VIDEOS,...DEMO_VIDEOS]);
    if(LOCAL_VIDEOS.length) setCur(0);
  },[refresh]);

  useEffect(()=>{
    apiFetch("/videos/feed?page=1&limit=20")
      .then(d=>{if(d?.length)setVideos([...LOCAL_VIDEOS,...d]);})
      .catch(()=>{});
  },[]);

  const del = id => {
    LOCAL_VIDEOS = LOCAL_VIDEOS.filter(v=>v.id!==id);
    setVideos(prev=>{
      const next=prev.filter(v=>v.id!==id);
      setCur(c=>Math.min(c,next.length-1));
      return next;
    });
    apiFetch(`/videos/${id}`,{method:"DELETE"}).catch(()=>{});
  };

  const go = d => setCur(c=>Math.max(0,Math.min(c+d,videos.length-1)));

  useEffect(()=>{
    const fn=e=>{
      if(e.key==="ArrowDown"||e.key==="j") go(1);
      if(e.key==="ArrowUp"  ||e.key==="k") go(-1);
    };
    window.addEventListener("keydown",fn);
    return ()=>window.removeEventListener("keydown",fn);
  },[]);

  return (
    <div style={{width:"100%",height:"100%",position:"relative",overflow:"hidden",touchAction:"none"}}
      onWheel={e=>{
        const now=Date.now(); if(now-lastW.current<700) return;
        lastW.current=now;
        if(e.deltaY>20)go(1); else if(e.deltaY<-20)go(-1);
      }}
      onTouchStart={e=>{touchY.current=e.touches[0].clientY;}}
      onTouchEnd={e=>{
        const dy=touchY.current-e.changedTouches[0].clientY;
        if(dy>55)go(1); else if(dy<-55)go(-1);
      }}>

      {videos.map((v,i)=>(
        <div key={v.id} style={{
          position:"absolute",inset:0,
          transform:`translateY(${(i-cur)*100}%)`,
          transition:"transform .32s cubic-bezier(.4,0,.2,1)",
          willChange:"transform",
        }}>
          <VideoCard v={v} active={i===cur} onDelete={del}/>
        </div>
      ))}

      {/* nav arrows */}
      {cur>0&&(
        <button onClick={()=>go(-1)} style={arrowBtn("top")}>▲</button>
      )}
      {cur<videos.length-1&&(
        <button onClick={()=>go(1)} style={arrowBtn("bottom")}>▼</button>
      )}

      {/* side dots */}
      <div style={{position:"absolute",right:4,top:"50%",transform:"translateY(-50%)",
        display:"flex",flexDirection:"column",gap:5,zIndex:10}}>
        {videos.slice(Math.max(0,cur-4),cur+5).map((_,i)=>{
          const idx=Math.max(0,cur-4)+i;
          return <div key={idx} onClick={()=>setCur(idx)} style={{
            width:idx===cur?4:3,height:idx===cur?20:6,
            borderRadius:10,cursor:"pointer",transition:"all .22s",
            background:idx===cur?T.accent:"rgba(255,255,255,.25)",
            boxShadow:idx===cur?GLOW_SM:"none",
          }}/>;
        })}
      </div>
    </div>
  );
}
const arrowBtn = pos => ({
  position:"absolute",[pos]:76,left:"50%",transform:"translateX(-50%)",
  background:"rgba(0,0,0,.65)",backdropFilter:"blur(8px)",
  border:`1px solid rgba(255,255,255,.1)`,color:"#fff",
  borderRadius:"50%",width:36,height:36,cursor:"pointer",
  fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",zIndex:6,
});

/* ══════════════════════════════════════════════════════════════════════
   UPLOAD MODAL
══════════════════════════════════════════════════════════════════════ */
function UploadModal({ onClose, onDone }) {
  const { user } = useApp();
  const [file,   setFile]  = useState(null);
  const [blob,   setBlob]  = useState(null);
  const [title,  setTitle] = useState("");
  const [desc,   setDesc]  = useState("");
  const [done,   setDone]  = useState(false);
  const [err,    setErr]   = useState("");

  const pick = e => {
    const f=e.target.files[0]; if(!f) return;
    if(!f.type.startsWith("video/")) return setErr("Shyiramo file ya video gusa (mp4, mov, avi…)");
    setErr(""); setFile(f);
    if(blob) URL.revokeObjectURL(blob);
    setBlob(URL.createObjectURL(f));
  };

  const submit = () => {
    if(!file) return setErr("Hitamo video mbere");
    const nv = {
      id:Date.now(), username:user?.username||"wowe",
      display_name:user?.display_name||user?.username||"Wowe",
      is_verified:false,
      title:title||file.name.replace(/\.[^.]+$/,""),
      description:desc, video_url:blob,
      like_count:0, comment_count:0, view_count:0,
      liked_by_me:false, saved_by_me:false,
      created_at:new Date().toISOString(), isLocal:true,
    };
    const form=new FormData();
    form.append("video",file);form.append("title",title);form.append("description",desc);
    fetch(`${API}/videos/upload`,{method:"POST",
      headers:{Authorization:`Bearer ${localStorage.getItem("king_token")}`},body:form}).catch(()=>{});
    LOCAL_VIDEOS.unshift(nv);
    setDone(true);
    setTimeout(()=>{onDone();onClose();},1100);
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.9)",
      display:"flex",alignItems:"center",justifyContent:"center",
      zIndex:9999,padding:16,backdropFilter:"blur(12px)"}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:T.card,border:`1px solid ${T.border}`,borderRadius:24,
        padding:"28px 24px",width:"100%",maxWidth:440,
        boxShadow:"0 28px 90px rgba(0,0,0,.85)",
        animation:"modalIn .25s cubic-bezier(.34,1.56,.64,1)",
      }}>
        {done?(
          <div style={{textAlign:"center",padding:"36px 0"}}>
            <div style={{fontSize:60,marginBottom:12}}>✅</div>
            <div style={{color:T.text,fontWeight:900,fontSize:20}}>
              Video yongewe ku feed!
            </div>
            <div style={{color:T.sub,fontSize:13,marginTop:6}}>
              Watermark ya KING DESIGN CO.LTD izagaragara
            </div>
          </div>
        ):(
          <>
            <div style={{display:"flex",justifyContent:"space-between",
              alignItems:"center",marginBottom:20}}>
              <div>
                <div style={{color:T.text,fontWeight:900,fontSize:18}}>📤 Ohereza Video</div>
                <div style={{color:T.sub,fontSize:12,marginTop:2}}>Watermark izagaragara nyuma</div>
              </div>
              <button onClick={onClose} style={{background:"none",border:"none",
                color:T.sub,fontSize:22,cursor:"pointer"}}>✕</button>
            </div>

            {/* drop zone */}
            <div style={{
              border:blob?`2px solid rgba(255,45,85,.4)`:`2px dashed ${T.border}`,
              borderRadius:18,padding:blob?8:"32px 16px",textAlign:"center",
              marginBottom:16,background:T.surface,cursor:"pointer",
              transition:"all .2s",
            }} onClick={()=>document.getElementById("kfp").click()}>
              {blob?(
                <video src={blob} controls style={{maxHeight:200,width:"100%",
                  borderRadius:12,objectFit:"contain"}}
                  onClick={e=>e.stopPropagation()}/>
              ):(
                <>
                  <div style={{fontSize:48,marginBottom:10}}>🎬</div>
                  <div style={{color:T.sub,fontSize:14,fontWeight:600}}>
                    Kanda hano cyangwa zana video yawe
                  </div>
                  <div style={{color:T.muted,fontSize:12,marginTop:5}}>
                    MP4 · MOV · AVI · WebM · max 500MB
                  </div>
                </>
              )}
              <input id="kfp" type="file" accept="video/*"
                onChange={pick} style={{display:"none"}}/>
            </div>

            {blob&&(
              <button onClick={()=>{setFile(null);setBlob(null);}}
                style={{background:"none",border:"none",color:T.sub,
                  fontSize:12,cursor:"pointer",marginBottom:10,display:"block"}}>
                🗑 Hindura video
              </button>
            )}

            <KInput placeholder="Umutwe wa video (optional)"
              value={title} onChange={e=>setTitle(e.target.value)}/>
            <KTextarea placeholder="Sobanura… #hashtag @mention"
              value={desc} onChange={e=>setDesc(e.target.value)} rows={3}/>

            {err&&<div style={{color:T.accent,fontSize:12,marginBottom:10}}>{err}</div>}
            <Btn v="primary" full disabled={!file} onClick={submit}>
              🚀 Ohereza Kuri Feed
            </Btn>
          </>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   SEARCH PAGE
══════════════════════════════════════════════════════════════════════ */
function SearchPage() {
  const { setDMTarget, setTab, user, openAuth } = useApp();
  const [q,   setQ]    = useState("");
  const [vids, setVids]= useState([]);
  const [ppl,  setPpl] = useState([]);
  const [tab,  setLTab]= useState("videos");
  const [busy, setBusy]= useState(false);

  useEffect(()=>{
    if(!q.trim()){setVids([]);setPpl([]);return;}
    const t=setTimeout(async()=>{
      setBusy(true);
      const ql=q.toLowerCase();
      const lv=[...LOCAL_VIDEOS,...DEMO_VIDEOS].filter(v=>
        [v.title,v.description,v.username].some(s=>s?.toLowerCase().includes(ql)));
      const lu=DEMO_USERS.filter(u=>
        [u.username,u.display_name,u.bio].some(s=>s?.toLowerCase().includes(ql)));
      try{
        const [rv,rp]=await Promise.all([
          apiFetch(`/videos/search?q=${encodeURIComponent(q)}`).catch(()=>[]),
          apiFetch(`/users/search/people?q=${encodeURIComponent(q)}`).catch(()=>[]),
        ]);
        setVids([...lv,...rv.filter(v=>!lv.find(l=>l.id===v.id))]);
        setPpl([...lu,...rp.filter(p=>!lu.find(l=>l.username===p.username))]);
      }catch{setVids(lv);setPpl(lu);}
      setBusy(false);
    },350);
    return ()=>clearTimeout(t);
  },[q]);

  return (
    <div style={{padding:"16px 16px 88px",height:"100%",overflowY:"auto"}}>
      {/* search bar */}
      <div style={{display:"flex",alignItems:"center",gap:10,
        background:T.surface,border:`1.5px solid ${T.border}`,
        borderRadius:16,padding:"10px 16px",marginBottom:16,
        boxShadow:`0 2px 12px rgba(0,0,0,.3)`}}>
        <span style={{fontSize:18,opacity:.6}}>🔍</span>
        <input value={q} onChange={e=>setQ(e.target.value)} autoFocus
          placeholder="Shakisha video, abantu..."
          style={{flex:1,background:"transparent",border:"none",
            color:T.text,fontSize:15,outline:"none",fontFamily:"inherit"}}/>
        {q&&<button onClick={()=>setQ("")} style={{background:"none",border:"none",
          color:T.sub,fontSize:17,cursor:"pointer"}}>✕</button>}
      </div>

      {q&&(
        <>
          <div style={{display:"flex",gap:8,marginBottom:16}}>
            <Pill active={tab==="videos"} onClick={()=>setLTab("videos")}>🎬 Videos</Pill>
            <Pill active={tab==="people"} onClick={()=>setLTab("people")}>👤 Abantu</Pill>
          </div>

          {busy&&<Blank icon="⏳" text="Gushakisha…"/>}

          {!busy&&tab==="videos"&&(
            vids.length===0?<Blank icon="🎬" text="Nta bisubizo"/>
            :<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {vids.map(v=>(
                <div key={v.id} style={{background:T.card,borderRadius:16,
                  overflow:"hidden",border:`1px solid ${T.border}`,
                  boxShadow:`0 4px 16px rgba(0,0,0,.4)`}}>
                  <div style={{aspectRatio:"9/16",background:T.surface,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:32,position:"relative"}}>
                    🎬
                    {/* king watermark overlay */}
                    <div style={{position:"absolute",bottom:6,left:6,
                      background:"rgba(0,0,0,.6)",borderRadius:10,
                      padding:"2px 7px",fontSize:7,fontWeight:800,letterSpacing:1,
                      color:T.gold}}>👑 KING</div>
                  </div>
                  <div style={{padding:"10px 12px"}}>
                    <div style={{color:T.text,fontSize:12,fontWeight:700,
                      overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                      {v.title||"@"+v.username}
                    </div>
                    <div style={{color:T.sub,fontSize:11,marginTop:3}}>
                      ❤️ {fmt(v.like_count)} · 👁 {fmt(v.view_count)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!busy&&tab==="people"&&(
            ppl.length===0?<Blank icon="👤" text="Nta muntu ubonetse"/>
            :ppl.map(p=>(
              <div key={p.username} style={{display:"flex",alignItems:"center",
                gap:14,padding:"14px 0",borderBottom:`1px solid ${T.border}`}}>
                <Avatar name={p.username} size={52} verified={p.is_verified}/>
                <div style={{flex:1}}>
                  <div style={{color:T.text,fontWeight:800,fontSize:15,
                    display:"flex",alignItems:"center",gap:6}}>
                    {p.display_name}
                  </div>
                  <div style={{color:T.sub,fontSize:12,marginTop:2}}>
                    @{p.username} · {fmt(p.follower_count)} bamurikira
                  </div>
                  {p.bio&&<div style={{color:T.sub,fontSize:12,marginTop:3}}>{p.bio}</div>}
                </div>
                <FollowBtn username={p.username}/>
              </div>
            ))
          )}
        </>
      )}
      {!q&&(
        <>
          <div style={{color:T.sub,fontSize:12,fontWeight:700,letterSpacing:1,
            marginBottom:12,marginTop:4}}>ABANTU BAZWI</div>
          {DEMO_USERS.map(p=>(
            <div key={p.username} style={{display:"flex",alignItems:"center",
              gap:14,padding:"12px 0",borderBottom:`1px solid ${T.border}`}}>
              <Avatar name={p.username} size={50} verified={p.is_verified}/>
              <div style={{flex:1}}>
                <div style={{color:T.text,fontWeight:800,fontSize:14}}>{p.display_name}</div>
                <div style={{color:T.sub,fontSize:12,marginTop:2}}>
                  @{p.username} · {fmt(p.follower_count)} bamurikira
                </div>
              </div>
              <FollowBtn username={p.username}/>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/* ── Follow button ── */
function FollowBtn({ username }) {
  const { user, openAuth } = useApp();
  const [following, setFollowing] = useState(FOLLOWS.has(username));

  const toggle = e => {
    e.stopPropagation();
    if(!user) return openAuth();
    if(following){ FOLLOWS.delete(username); setFollowing(false); }
    else { FOLLOWS.add(username); setFollowing(true); }
    apiFetch(`/users/${username}/follow`,{method:"POST"}).catch(()=>{});
  };

  return (
    <Btn sm v={following?"ghost":"primary"}
      style={following?{color:T.accent,borderColor:T.accent,background:"transparent"}:undefined}
      onClick={toggle}>
      {following?"✓ Ukurikira":"+ Kurikira"}
    </Btn>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   MESSAGES / DM PAGE
══════════════════════════════════════════════════════════════════════ */
function MessagesPage() {
  const { user, openAuth, dmTarget, setDMTarget } = useApp();
  const [chat, setChat] = useState(null);

  useEffect(()=>{
    if(dmTarget){ setChat(dmTarget); setDMTarget(null); }
  },[dmTarget]);

  if(!user) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center",height:"100%",gap:16,padding:24,textAlign:"center"}}>
      <div style={{fontSize:60}}>✉️</div>
      <div style={{color:T.text,fontSize:20,fontWeight:800}}>Ubutumwa bwawe</div>
      <div style={{color:T.sub,fontSize:14}}>Injira ngo ubone no kohereza ubutumwa</div>
      <Btn onClick={openAuth}>Injira / Iyandikishe</Btn>
    </div>
  );

  if(chat) return <ChatWindow user={user} other={chat} onBack={()=>setChat(null)}/>;

  /* thread list */
  const threads = Object.keys(DM_THREADS);
  const suggestUsers = DEMO_USERS.filter(u=>u.username!==user.username);

  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column"}}>
      <div style={{padding:"16px 18px 12px",borderBottom:`1px solid ${T.border}`}}>
        <div style={{color:T.text,fontWeight:900,fontSize:20,marginBottom:12}}>✉️ Ubutumwa</div>
        {/* new message search */}
        <div style={{display:"flex",alignItems:"center",gap:8,
          background:T.surface,border:`1px solid ${T.border}`,
          borderRadius:14,padding:"9px 14px"}}>
          <span style={{opacity:.5}}>🔍</span>
          <span style={{color:T.sub,fontSize:14}}>Shakisha umuntu…</span>
        </div>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"12px 0"}}>
        {/* existing threads */}
        {threads.map(uname=>{
          const msgs=DM_THREADS[uname]||[];
          const last=msgs[msgs.length-1];
          const u=DEMO_USERS.find(x=>x.username===uname)||{username:uname,display_name:uname};
          return (
            <div key={uname} onClick={()=>setChat(u)}
              style={{display:"flex",alignItems:"center",gap:14,
                padding:"13px 18px",cursor:"pointer",
                borderBottom:`1px solid ${T.border}`,
                transition:"background .15s",}}
              onMouseEnter={e=>e.currentTarget.style.background=T.lift}
              onMouseLeave={e=>e.currentTarget.style.background="none"}>
              <Avatar name={u.username} size={50} verified={u.is_verified}/>
              <div style={{flex:1,minWidth:0}}>
                <div style={{color:T.text,fontWeight:800,fontSize:14}}>{u.display_name}</div>
                <div style={{color:T.sub,fontSize:12,marginTop:3,
                  overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                  {last?`${last.from===user.username?"Wowe: ":""}${last.text}`:"Tangira ikiganiro…"}
                </div>
              </div>
              {last&&<div style={{color:T.sub,fontSize:10}}>{ago(last.ts)}</div>}
            </div>
          );
        })}

        {/* suggestions */}
        <div style={{padding:"16px 18px 8px"}}>
          <div style={{color:T.sub,fontSize:11,fontWeight:700,
            letterSpacing:1.2,marginBottom:12}}>TANGIRA IKIGANIRO</div>
          {suggestUsers.map(u=>(
            <div key={u.username} onClick={()=>setChat(u)}
              style={{display:"flex",alignItems:"center",gap:14,
                padding:"11px 0",borderBottom:`1px solid ${T.border}`,cursor:"pointer"}}>
              <Avatar name={u.username} size={46} verified={u.is_verified}/>
              <div style={{flex:1}}>
                <div style={{color:T.text,fontWeight:700,fontSize:14}}>{u.display_name}</div>
                <div style={{color:T.sub,fontSize:12}}>@{u.username}</div>
              </div>
              <div style={{color:T.accent,fontSize:12,fontWeight:700}}>Bwira →</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChatWindow({ user, other, onBack }) {
  const key = other.username;
  if(!DM_THREADS[key]) DM_THREADS[key]=[];
  const [msgs,  setMsgs] = useState([...DM_THREADS[key]]);
  const [txt,   setTxt]  = useState("");
  const endRef = useRef(null);

  const send = () => {
    if(!txt.trim()) return;
    const m={id:Date.now(),from:user.username,text:txt,ts:new Date().toISOString()};
    DM_THREADS[key].push(m);
    setMsgs([...DM_THREADS[key]]);
    setTxt("");
    setTimeout(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),50);
    apiFetch(`/messages`,{method:"POST",body:JSON.stringify({to:other.username,text:txt})}).catch(()=>{});
  };

  /* fake reply after 1.5s */
  const fakeReplies = [
    "Murakoze! 🙏","Neza cyane!","Bite se?","Ngwino!","Ndakurikiye 🔥",
    "Superbe!","Waramutse?","Ndagukunda ibi!","OK muraho 😊","Nshimishijwe!",
  ];
  useEffect(()=>{
    if(msgs.length&&msgs[msgs.length-1].from===user.username){
      const t=setTimeout(()=>{
        const r={id:Date.now()+1,from:other.username,
          text:fakeReplies[Math.floor(Math.random()*fakeReplies.length)],
          ts:new Date().toISOString()};
        DM_THREADS[key].push(r);
        setMsgs([...DM_THREADS[key]]);
        setTimeout(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),50);
      },1500);
      return ()=>clearTimeout(t);
    }
  },[msgs.length]);

  return (
    <div style={{height:"100%",display:"flex",flexDirection:"column"}}>
      {/* header */}
      <div style={{display:"flex",alignItems:"center",gap:14,
        padding:"14px 18px",borderBottom:`1px solid ${T.border}`,
        background:T.card}}>
        <button onClick={onBack} style={{background:"none",border:"none",
          color:T.sub,fontSize:22,cursor:"pointer",padding:"0 6px 0 0"}}>←</button>
        <Avatar name={other.username} size={40} ring verified={other.is_verified}/>
        <div>
          <div style={{color:T.text,fontWeight:800,fontSize:15}}>{other.display_name}</div>
          <div style={{color:T.sub,fontSize:12}}>@{other.username}</div>
        </div>
        <div style={{marginLeft:"auto"}}>
          <FollowBtn username={other.username}/>
        </div>
      </div>

      {/* messages */}
      <div style={{flex:1,overflowY:"auto",padding:"16px 16px 8px"}}>
        {msgs.length===0&&(
          <div style={{textAlign:"center",paddingTop:40}}>
            <Avatar name={other.username} size={70}/>
            <div style={{color:T.text,fontWeight:800,fontSize:16,marginTop:14}}>
              {other.display_name}
            </div>
            <div style={{color:T.sub,fontSize:13,marginTop:6}}>
              Tangira ikiganiro n'uyu muntu!
            </div>
          </div>
        )}
        {msgs.map(m=>{
          const mine=m.from===user.username;
          return (
            <div key={m.id} style={{display:"flex",justifyContent:mine?"flex-end":"flex-start",
              marginBottom:10,gap:8,alignItems:"flex-end"}}>
              {!mine&&<Avatar name={other.username} size={28}/>}
              <div style={{
                maxWidth:"72%",padding:"10px 14px",
                borderRadius:mine?"18px 18px 4px 18px":"18px 18px 18px 4px",
                background:mine?GRAD:T.lift,
                color:"#fff",fontSize:14,lineHeight:1.5,
                boxShadow:mine?GLOW_SM:"none",
              }}>
                {m.text}
                <div style={{fontSize:9,color:mine?"rgba(255,255,255,.6)":T.sub,
                  marginTop:4,textAlign:mine?"right":"left"}}>
                  {ago(m.ts)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef}/>
      </div>

      {/* input */}
      <div style={{padding:"10px 14px 22px",borderTop:`1px solid ${T.border}`,
        display:"flex",gap:10,alignItems:"center",background:T.card}}>
        <input value={txt} onChange={e=>setTxt(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&send()}
          placeholder={`Bwira ${other.display_name}…`}
          style={{flex:1,...IBase,marginBottom:0,borderRadius:30,padding:"11px 18px",fontSize:14}}/>
        <button onClick={send} disabled={!txt.trim()} style={{
          background:txt.trim()?GRAD:"rgba(255,255,255,.06)",
          border:"none",borderRadius:"50%",width:46,height:46,
          color:"#fff",fontSize:20,cursor:txt.trim()?"pointer":"default",
          display:"flex",alignItems:"center",justifyContent:"center",
          transition:"all .2s",boxShadow:txt.trim()?GLOW:"none",
        }}>→</button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   NOTIFICATIONS
══════════════════════════════════════════════════════════════════════ */
function NotifPage() {
  const { user } = useApp();
  const [list,setList]=useState([]);
  const ICONS={like:"❤️",comment:"💬",follow:"👤",mention:"@"};

  useEffect(()=>{
    if(!user)return;
    apiFetch("/notifications")
      .then(d=>{setList(d);apiFetch("/notifications/read-all",{method:"POST"}).catch(()=>{});})
      .catch(()=>{});
  },[user]);

  return (
    <div style={{padding:"16px 16px 88px",height:"100%",overflowY:"auto"}}>
      <div style={{color:T.text,fontWeight:900,fontSize:20,marginBottom:18}}>
        🔔 Impanuka
      </div>
      {!user?<Blank icon="🔔" text="Injira ngo ubone impanuka zawe"/>
        :list.length===0?<Blank icon="✨" text="Nta mpanuka nshya. Ohereza video ya mbere!"/>
        :list.map(n=>(
          <div key={n.id} style={{display:"flex",alignItems:"center",gap:14,
            padding:"14px 0",borderBottom:`1px solid ${T.border}`,
            opacity:n.is_read?.5:1}}>
            <div style={{width:46,height:46,borderRadius:"50%",
              background:T.lift,border:`1px solid ${T.border}`,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>
              {ICONS[n.type]||"🔔"}
            </div>
            <div style={{flex:1}}>
              <div style={{color:T.text,fontSize:13,lineHeight:1.5}}>{n.message}</div>
              <div style={{color:T.sub,fontSize:11,marginTop:3}}>{ago(n.created_at)}</div>
            </div>
            {!n.is_read&&(
              <div style={{width:8,height:8,borderRadius:"50%",
                background:T.accent,boxShadow:GLOW_SM}}/>
            )}
          </div>
        ))
      }
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   PROFILE
══════════════════════════════════════════════════════════════════════ */
function ProfilePage() {
  const { user, logout, openAuth } = useApp();
  const myVids=LOCAL_VIDEOS.filter(v=>v.username===user?.username);

  if(!user) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center",height:"100%",gap:16,padding:24,textAlign:"center"}}>
      <div style={{fontSize:64}}>👤</div>
      <div style={{color:T.text,fontSize:22,fontWeight:900}}>Injira muri konti yawe</div>
      <div style={{color:T.sub,fontSize:14,lineHeight:1.6,maxWidth:260}}>
        Fungura konti kugira ngo uone profil no gucunga video zawe
      </div>
      <Btn onClick={openAuth} style={{marginTop:8}}>Injira / Iyandikishe</Btn>
    </div>
  );

  return (
    <div style={{height:"100%",overflowY:"auto"}}>
      {/* cover */}
      <div style={{height:120,background:`linear-gradient(135deg,rgba(255,45,85,.25),rgba(255,149,0,.15))`,
        position:"relative"}}>
        <div style={{position:"absolute",inset:0,
          backgroundImage:`radial-gradient(circle at 30% 50%, rgba(255,45,85,.15) 0%, transparent 60%),
            radial-gradient(circle at 70% 50%, rgba(255,149,0,.1) 0%, transparent 60%)`}}/>
      </div>

      <div style={{padding:"0 18px",marginTop:-52}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:14}}>
          <Avatar name={user.display_name||user.username} size={90}
            ring verified={user.is_verified}/>
          <Btn v="ghost" sm onClick={logout}>Sohoka</Btn>
        </div>

        <div style={{color:T.text,fontWeight:900,fontSize:22}}>
          {user.display_name||user.username}
        </div>
        <div style={{color:T.sub,fontSize:14,marginTop:2}}>@{user.username}</div>
        {user.bio&&<div style={{color:T.sub,fontSize:13,marginTop:8,lineHeight:1.6}}>{user.bio}</div>}

        {/* stats */}
        <div style={{display:"flex",gap:0,marginTop:18,marginBottom:22,
          background:T.surface,borderRadius:18,overflow:"hidden",
          border:`1px solid ${T.border}`}}>
          {[["Videos",myVids.length],["Bamurikira",user.follower_count||0],
            ["Akurikira",user.following_count||0],["Bamurikira",FOLLOWS.size]].map(([l,v],i)=>(
            <div key={i} style={{flex:1,textAlign:"center",padding:"14px 0",
              borderRight:i<3?`1px solid ${T.border}`:"none"}}>
              <div style={{color:T.text,fontWeight:900,fontSize:20,
                background:i===0?GRAD:"none",
                WebkitBackgroundClip:i===0?"text":"initial",
                WebkitTextFillColor:i===0?"transparent":"initial"}}>
                {fmt(v)}
              </div>
              <div style={{color:T.sub,fontSize:10,marginTop:2,fontWeight:600}}>{l}</div>
            </div>
          ))}
        </div>

        {/* uploaded videos grid */}
        <div style={{borderTop:`1px solid ${T.border}`,paddingTop:18}}>
          <div style={{color:T.sub,fontSize:11,fontWeight:700,letterSpacing:1.5,marginBottom:14}}>
            VIDEOS ZAWE
          </div>
          {myVids.length===0?(
            <div style={{textAlign:"center",padding:"40px 0",color:T.muted}}>
              <div style={{fontSize:44,marginBottom:12}}>🎬</div>
              <div style={{fontSize:14}}>Nta video urabasha. Kanda + ngo utangire!</div>
            </div>
          ):(
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:3}}>
              {myVids.map(v=>(
                <div key={v.id} style={{aspectRatio:"9/16",borderRadius:8,
                  overflow:"hidden",background:T.surface,position:"relative"}}>
                  <video src={v.video_url} style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                  {/* watermark badge */}
                  <div style={{position:"absolute",bottom:4,left:4,
                    background:"rgba(0,0,0,.7)",borderRadius:6,padding:"2px 6px",
                    fontSize:7,fontWeight:800,color:T.gold,letterSpacing:.5}}>
                    👑 KING
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   AUTH MODAL
══════════════════════════════════════════════════════════════════════ */
function AuthModal({ onClose, onSuccess }) {
  const [mode,setMode]=useState("login");
  const [form,setForm]=useState({username:"",display_name:"",email:"",password:""});
  const [err, setErr] =useState("");
  const [load,setLoad]=useState(false);

  const submit=async e=>{
    e.preventDefault();setLoad(true);setErr("");
    try{
      const data=await apiFetch(`/auth/${mode}`,{method:"POST",body:JSON.stringify(form)});
      localStorage.setItem("king_token",data.token);
      localStorage.setItem("king_user",JSON.stringify(data.user));
      onSuccess(data.user);
    }catch(ex){
      if(form.email&&form.password){
        const u={id:99,username:form.email.split("@")[0],
          display_name:mode==="register"?form.display_name||form.email.split("@")[0]:form.email.split("@")[0]};
        localStorage.setItem("king_user",JSON.stringify(u));
        onSuccess(u);
      }else setErr(ex.message);
    }
    setLoad(false);
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.92)",
      display:"flex",alignItems:"center",justifyContent:"center",
      zIndex:9999,padding:16,backdropFilter:"blur(14px)"}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:T.card,border:`1px solid ${T.border}`,borderRadius:26,
        padding:"36px 28px",width:"100%",maxWidth:390,
        boxShadow:"0 32px 100px rgba(0,0,0,.9)",
        animation:"modalIn .28s cubic-bezier(.34,1.56,.64,1)",
      }}>
        {/* logo */}
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{fontSize:38,marginBottom:4}}>👑</div>
          <div style={{fontSize:28,fontWeight:900,letterSpacing:6,
            background:GRAD,WebkitBackgroundClip:"text",
            WebkitTextFillColor:"transparent"}}>KING</div>
          <div style={{fontSize:9,color:T.sub,letterSpacing:3,marginTop:2,fontWeight:700}}>
            DESIGN CO.LTD
          </div>
          <div style={{width:60,height:1.5,margin:"12px auto",background:GRAD,borderRadius:1}}/>
          <div style={{color:T.sub,fontSize:13}}>
            {mode==="login"?"Injira mu konti yawe":"Fungura konti nshya"}
          </div>
        </div>

        {/* tabs */}
        <div style={{display:"flex",background:T.surface,borderRadius:14,
          padding:3,marginBottom:22,border:`1px solid ${T.border}`}}>
          {[["login","Injira"],["register","Iyandikishe"]].map(([m,lbl])=>(
            <button key={m} onClick={()=>setMode(m)} style={{
              flex:1,padding:"9px 0",borderRadius:12,border:"none",
              background:mode===m?GRAD:"transparent",
              color:"#fff",fontWeight:800,cursor:"pointer",fontSize:13,
              fontFamily:"inherit",boxShadow:mode===m?GLOW_SM:"none",
              transition:"all .2s",
            }}>{lbl}</button>
          ))}
        </div>

        <form onSubmit={submit}>
          {mode==="register"&&<>
            <KInput placeholder="Username" value={form.username}
              onChange={e=>setForm({...form,username:e.target.value})} required/>
            <KInput placeholder="Izina ryawe ruzuye" value={form.display_name}
              onChange={e=>setForm({...form,display_name:e.target.value})}/>
          </>}
          <KInput placeholder="Email" type="email" value={form.email}
            onChange={e=>setForm({...form,email:e.target.value})} required/>
          <KInput placeholder="Password" type="password" value={form.password}
            onChange={e=>setForm({...form,password:e.target.value})} required/>
          {err&&<div style={{color:T.accent,fontSize:12,marginBottom:10,
            background:"rgba(255,45,85,.08)",padding:"8px 12px",borderRadius:10}}>{err}</div>}
          <Btn v="primary" full disabled={load}>
            {load?"⏳ Gutegereza…":mode==="login"?"Injira →":"Fungura Konti →"}
          </Btn>
        </form>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   BOTTOM NAV
══════════════════════════════════════════════════════════════════════ */
function BottomNav({ tab, setTab, onUpload, unread }) {
  const items=[
    {id:"feed",    icon:"🏠", lbl:"Ahabanza"},
    {id:"search",  icon:"🔍", lbl:"Shakisha"},
    {id:"upload",  icon:null,  lbl:""},
    {id:"messages",icon:"✉️",  lbl:"Bwira",  badge:0},
    {id:"profile", icon:"👤", lbl:"Profil"},
  ];
  return (
    <div style={{
      position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
      width:"100%",maxWidth:480,
      background:"rgba(8,8,12,.96)",backdropFilter:"blur(24px)",
      borderTop:`1px solid ${T.border}`,
      display:"flex",justifyContent:"space-around",alignItems:"center",
      height:66,zIndex:100,
    }}>
      {items.map(it=>(
        <button key={it.id}
          onClick={()=>it.id==="upload"?onUpload():setTab(it.id)}
          style={{background:"none",border:"none",cursor:"pointer",
            display:"flex",flexDirection:"column",alignItems:"center",
            gap:3,padding:"4px 8px",position:"relative"}}>
          {it.id==="upload"?(
            <div style={{
              width:52,height:52,borderRadius:16,
              background:GRAD,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:28,fontWeight:900,color:"#fff",
              boxShadow:GLOW,
              transform:"translateY(-10px)",
              border:`2px solid rgba(255,255,255,.15)`,
            }}>+</div>
          ):(
            <>
              <div style={{
                fontSize:22,
                filter:tab===it.id?"none":"grayscale(1) opacity(.4)",
                transition:"filter .2s, transform .2s",
                transform:tab===it.id?"scale(1.15)":"scale(1)",
              }}>{it.icon}</div>
              <div style={{
                fontSize:9,fontWeight:tab===it.id?800:500,
                color:tab===it.id?T.accent:T.sub,
                transition:"color .2s",
              }}>{it.lbl}</div>
              {it.badge>0&&(
                <div style={{position:"absolute",top:0,right:2,
                  background:T.accent,color:"#fff",borderRadius:"50%",
                  width:16,height:16,fontSize:8,fontWeight:900,
                  display:"flex",alignItems:"center",justifyContent:"center",
                  border:`1.5px solid ${T.bg}`,boxShadow:GLOW_SM}}>
                  {it.badge>9?"9+":it.badge}
                </div>
              )}
            </>
          )}
        </button>
      ))}
    </div>
  );
}



/* ══════════════════════════════════════════════════════════════════════
   ROOT APP
══════════════════════════════════════════════════════════════════════ */
export default function App() {
  const [user,     setUser]    = useState(()=>{
    try{return JSON.parse(localStorage.getItem("king_user"));}catch{return null;}
  });
  const [tab,      setTab]     = useState("feed");
  const [showAuth, setAuth]    = useState(false);
  const [showUp,   setUp]      = useState(false);
  const [refresh,  setRefresh] = useState(0);
  const [unread,   setUnread]  = useState(0);
  const [dmTarget, setDMTarget]= useState(null);

  const logout=()=>{setUser(null);localStorage.removeItem("king_token");localStorage.removeItem("king_user");};
  const openAuth=()=>setAuth(true);

  useEffect(()=>{
    if(!user)return;
    apiFetch("/notifications").then(n=>setUnread(n.filter(x=>!x.is_read).length)).catch(()=>{});
  },[user]);

  /* open DM tab when target set */
  useEffect(()=>{ if(dmTarget) setTab("messages"); },[dmTarget]);

  return (
    <Ctx.Provider value={{ user, logout, openAuth, setTab, dmTarget, setDMTarget }}>
      <div style={{
        width:"100%",maxWidth:480,margin:"0 auto",
        height:"100dvh",position:"relative",
        background:T.bg,overflow:"hidden",
        fontFamily:"'Syne',sans-serif",
      }}>
        {/* ── global styles ── */}
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800;900&display=swap');
          *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
          body{margin:0;background:${T.bg};font-family:'Syne',sans-serif}
          input,textarea,button{font-family:'Syne',sans-serif}
          input::placeholder,textarea::placeholder{color:${T.muted};opacity:1}
          ::-webkit-scrollbar{width:2px}
          ::-webkit-scrollbar-thumb{background:rgba(255,45,85,.3);border-radius:2px}
          @keyframes spin{to{transform:rotate(360deg)}}
          @keyframes sheetUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
          @keyframes modalIn{from{transform:scale(.86) translateY(20px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}
          @keyframes fadeIn{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:scale(1)}}
          @keyframes pulse{0%,100%{opacity:1;transform:translate(-50%,-50%) scale(1)}50%{opacity:.4;transform:translate(-50%,-50%) scale(1.04)}}
          @keyframes ringPulse{0%,100%{opacity:1;transform:translate(-50%,-50%) scale(1)}50%{opacity:.3;transform:translate(-50%,-50%) scale(1.05)}}
          @keyframes crownFloat{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-8px) rotate(3deg)}}
          @keyframes shine{0%{transform:rotate(-20deg) translateX(-100%)}50%,100%{transform:rotate(-20deg) translateX(200%)}}
          @keyframes progress{from{width:0}to{width:100%}}
          @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
        `}</style>

        {/* ── top bar ── */}
        <div style={{
          position:"absolute",top:0,left:0,right:0,height:50,
          display:"flex",alignItems:"center",justifyContent:"center",
          background:"linear-gradient(to bottom,rgba(8,8,12,.95),transparent)",
          zIndex:60,pointerEvents:tab==="feed"?"none":"all",
        }}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:15}}>👑</span>
            <span style={{fontSize:18,fontWeight:900,letterSpacing:4,
              background:GRAD,WebkitBackgroundClip:"text",
              WebkitTextFillColor:"transparent"}}>KING</span>
          </div>
        </div>

        {/* ── pages ── */}
        <div style={{
          position:"absolute",
          top:tab==="feed"?0:50,
          left:0,right:0,bottom:66,
          overflow:tab==="feed"?"hidden":"auto",
        }}>
          {tab==="feed"     && <FeedPage refresh={refresh}/>}
          {tab==="search"   && <SearchPage/>}
          {tab==="messages" && <MessagesPage/>}
          {tab==="notif"    && <NotifPage/>}
          {tab==="profile"  && <ProfilePage/>}
        </div>

        <BottomNav tab={tab} setTab={setTab} unread={unread}
          onUpload={()=>{if(!user)setAuth(true);else setUp(true);}}/>

        {showAuth&&(
          <AuthModal onClose={()=>setAuth(false)}
            onSuccess={u=>{setUser(u);setAuth(false);}}/>
        )}
        {showUp&&(
          <UploadModal onClose={()=>setUp(false)}
            onDone={()=>{setRefresh(r=>r+1);setTab("feed");}}/>
        )}
      </div>
    </Ctx.Provider>
  );
}
