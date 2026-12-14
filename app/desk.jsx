'use client';
import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {dayOf,filterGames,leagues,samples} from '../lib/games.mjs';

function getClient(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url,key):null;
}
function Auth({db,user}){
  const [open,setOpen]=useState(false),[note,setNote]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){
    e.preventDefault(); const form=new FormData(e.currentTarget);
    const credentials={email:String(form.get('email')).trim(),password:String(form.get('password'))};
    const signup=e.nativeEvent.submitter?.value==='signup';
    setBusy(true);setNote('');
    try {
      const {data,error}=signup?await db.auth.signUp(credentials):await db.auth.signInWithPassword(credentials);
      if(error)throw error;
      if(data.session)setOpen(false);else setNote('Check your email to confirm your account, then sign in.');
    } catch(err){setNote(err.message);} finally{setBusy(false);}
  }
  if(user)return <button onClick={async()=>{const {error}=await db.auth.signOut(); if(error)setNote(error.message);}} title={user.email}>Sign out</button>;
  return <div className="account"><button onClick={()=>setOpen(!open)} aria-expanded={open}>Sign in</button>{open&&<form className="authbox" onSubmit={submit}><h2>Save your watchlist</h2><p>Sign in to see today’s picks on another device.</p><label>Email<input type="email" name="email" autoComplete="email" required/></label><label>Password<input type="password" name="password" minLength="6" autoComplete="current-password" required/></label><button disabled={!db||busy}>Sign in</button> <button value="signup" disabled={!db||busy}>Create account</button><p role="status">{db?note:'Account access is unavailable.'}</p></form>}</div>;
}

export default function Desk(){
  const [db,setDb]=useState(null),[user,setUser]=useState(null),[ready,setReady]=useState(false);
  const [zone,setZone]=useState(''),[day,setDay]=useState(''),[demo,setDemo]=useState(false);
  const [games,setGames]=useState([]),[stories,setStories]=useState([]),[warnings,setWarnings]=useState([]),[newsWarn,setNewsWarn]=useState(false),[loading,setLoading]=useState(true);
  const [league,setLeague]=useState(''),[ranked,setRanked]=useState(false),[sort,setSort]=useState('time'),[watch,setWatch]=useState(false);
  const [picks,setPicks]=useState([]),[identity,setIdentity]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [tick,setTick]=useState(0);
  const scope=[day,demo?'demo':'live',demo?'guest':user?.id||'guest'].join('/');
  useEffect(()=>{
    const z=Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';setZone(z);
    const update=()=>setDay(dayOf(new Date(),z));update(); const timer=setInterval(update,1000);
    const client=getClient();setDb(client);
    const sub=client?.auth.onAuthStateChange((_event,session)=>{setUser(session?.user||null);setReady(true);});
    if(!client)setReady(true);
    return ()=>{clearInterval(timer);sub?.data.subscription.unsubscribe();};
  },[]);
  useEffect(()=>{
    if(!day || !zone)return;
    let active=true;const ctl=new AbortController();
    setGames([]);setStories([]);setWarnings([]);setNewsWarn(false);
    if(demo){setGames(samples(day));setLoading(false);return;}
    setLoading(true);
    async function load(news=false){
      if(document.hidden)return;
      try{
        const r=await fetch('/api/feed?zone='+encodeURIComponent(zone)+(news?'&kind=news':''),{signal:ctl.signal});
        if(!r.ok)throw Error(); const data=await r.json();if(!active||data.day!==day)return;
        if(news){setStories(data.stories);setNewsWarn(data.warnings.length>0);}
        else{setGames(old=>[...data.games,...old.filter(g=>data.warnings.includes(g.league)&&!data.games.some(n=>n.id===g.id)).map(g=>({...g,delayed:true}))]);setWarnings(data.warnings);}
      }catch{if(active){if(news)setNewsWarn(true);else{setWarnings(Object.keys(leagues));setGames(old=>old.map(g=>({...g,delayed:true})));}}}
      finally{if(active&&!news)setLoading(false);}
    }
    const wake=()=>{if(!document.hidden){load();load(true);}};
    wake();const scores=setInterval(()=>load(),30000),news=setInterval(()=>load(true),180000);
    document.addEventListener('visibilitychange',wake);
    return ()=>{active=false;ctl.abort();clearInterval(scores);clearInterval(news);document.removeEventListener('visibilitychange',wake);};
  },[day,zone,demo,tick]);
  useEffect(()=>{
    if(!ready||!day)return; let active=true;
    setMessage('');setIdentity('');setPicks([]);
    async function restore(){
      try{
        let list;
        if(user && !demo){
          const {data,error}=await db.from('watchlist_entries').select('matchup').eq('user_id',user.id).eq('game_day',day);
          if(error)throw error;list=data.map(row=>row.matchup);
        }else{list=JSON.parse(sessionStorage.getItem('gameday/'+scope)||'[]');}
        if(active){setPicks(Array.isArray(list)?list:[]);setIdentity(scope);}
      }catch{if(active)setMessage('Your watchlist could not load. Refresh to try again.');}
    }
    restore();return ()=>{active=false;};
  },[ready,day,scope,user?.id,db,demo,tick]);
  async function toggle(game){
    if(busy||scope!==identity)return;setBusy(true);setMessage('');
    const removing=picks.some(g=>g.id===game.id), next=removing?picks.filter(g=>g.id!==game.id):[...picks,game];
    try{
      if(user && !demo){
        const table=db.from('watchlist_entries');
        const {error}=removing?await table.delete().eq('user_id',user.id).eq('game_day',day).eq('game_id',game.id):
          await table.insert({user_id:user.id,game_day:day,game_id:game.id,matchup:game});
        if(error && !(error.code==='23505'&&!removing))throw error;
      }else sessionStorage.setItem('gameday/'+scope,JSON.stringify(next));
      setPicks(next);
    }catch{setMessage('Could not save this change. Please try again.');}finally{setBusy(false);}
  }
  const saved=identity===scope?picks:[];
  const watched=saved.map(p=>games.find(g=>g.id===p.id)||{...p,delayed:true});
  const visible=filterGames(watch?watched:games,league,ranked,sort);
  const related=demo?watched.map(g=>({title:'Sample preview: '+g.teams.map(t=>t.name).join(' at '),league:g.league})):
    [...new Map(stories.filter(s=>watched.some(g=>g.league===s.league&&g.teams.some(t=>s.ids.includes(t.id)))).map(s=>[s.href,s])).values()]
    .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,8);
  return <><header><div className="bar"><b>GAME DAY <span>/ WATCHLIST</span></b><Auth db={db} user={user}/></div></header>
    <main><section className="hero"><div><p className="date">{day?new Date(day+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}):'Today'}</p><h1>Today’s matchups</h1></div><div className="total"><strong>{saved.length}</strong><span>on your watchlist</span></div></section>
    <div className="views"><div><button aria-pressed={!watch} onClick={()=>setWatch(false)}>Scoreboard</button><button aria-pressed={watch} onClick={()=>setWatch(true)}>My watchlist ({saved.length})</button></div><label><input type="checkbox" checked={demo} disabled={busy} onChange={e=>setDemo(e.target.checked)}/> Demo mode</label></div>
    <div className="controls"><label>League<select value={league} onChange={e=>setLeague(e.target.value)}><option value="">All leagues</option>{Object.entries(leagues).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="time">Start time</option><option value="rank">Highest rank</option></select></label><label className="check"><input type="checkbox" checked={ranked} onChange={e=>setRanked(e.target.checked)}/> Top 25 only</label><button onClick={()=>setTick(t=>t+1)}>Refresh</button></div>
    {demo&&<p className="notice">Demo mode · Fictional matchups, scores, and spreads. Demo picks stay in this tab.</p>}
    {!demo&&warnings.length>0&&<p className="notice">Schedule coverage is incomplete for {warnings.map(k=>leagues[k]).join(', ')}.</p>}
    {message&&<p role="status" className="notice">{message}</p>}
    <section aria-label="Games" className="cards">{visible.map(g=>{const picked=saved.some(p=>p.id===g.id);
      return <article key={g.id}><div className="kicker"><span>{leagues[g.league]}</span><b>{g.delayed?'Last known':g.state==='in'?'● Live':g.state==='post'?'Final':new Date(g.date).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</b></div>
      {g.teams.map(t=><div key={t.id} className="team"><span>{t.rank&&<small>#{t.rank} </small>}{t.name}
        {Number.isFinite(t.spread)&&<small className="team-spread">Spread {t.spread===0?'PK':t.spread>0?'+'+t.spread:t.spread}</small>}
      </span><strong>{g.state==='pre'?'–':t.score}</strong></div>)}
      <div className="foot"><span>{g.detail}</span><button disabled={busy||scope!==identity} aria-pressed={picked} onClick={()=>toggle(g)}>{picked?'✓ Following':'+ Follow'}</button></div></article>;})}</section>
    {!visible.length&&<p className="empty">{loading?'Fetching today’s scoreboard…':watch?'No followed games match these filters. Open Scoreboard to add a game.':ranked?'No ranked matchups match these filters.':'No matchups available for this selection.'}</p>}
    <section className="news"><h2>Watchlist news</h2>{related.length?related.map(s=><p key={s.href||s.title}><small>{leagues[s.league]}</small>{s.href?<a href={s.href} target="_blank" rel="noreferrer">{s.title} ↗</a>:s.title}</p>):<p>{!saved.length?'Follow a matchup to see stories about its teams.':newsWarn?'Some team headlines are currently unavailable.':'No matching headlines in the latest feed.'}</p>}</section>
    <footer>Made for MIS325 · Scores and reporting via ESPN · Times in {zone||'your local time zone'}</footer></main></>;
}
