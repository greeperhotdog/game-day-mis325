import {dayOf,gameOf,leagues,paths} from '../../../lib/games.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
async function espn(league, endpoint, params, field) {
  const url='https://site.api.espn.com/apis/site/v2/sports/'+paths[league]+'/'+endpoint+'?'+new URLSearchParams(params);
  const r=await fetch(url,{next:{revalidate:field==='events'?25:180},signal:AbortSignal.timeout(6000)});
  if(!r.ok) throw Error('Feed unavailable');
  const items=(await r.json())[field];
  if(!Array.isArray(items)) throw Error('Unexpected feed');
  return items;
}
async function schedule(league,day,zone) {
  const p={limit:'1000'};
  if(league.startsWith('ncaa')) p.groups=league==='ncaaf'?'80':'50';
  const dates=[-1,0,1].map(shift=>new Date(Date.parse(day+'T12:00:00Z')+shift*86400000).toISOString().slice(0,10).replaceAll('-',''));
  const feeds=await Promise.allSettled(dates.map(dates=>espn(league,'scoreboard',{...p,dates},'events')));
  const found=new Map();
  function collect(events){for(const e of events){const g=gameOf(e,league); if(g && dayOf(g.date,zone)===day) found.set(g.id,g);}}
  for(const f of feeds) if(f.status==='fulfilled') collect(f.value);
  let partial=feeds.some(f=>f.status==='rejected');
  if(league==='ncaaf' && !found.size){
    try{collect(await espn(league,'scoreboard',p,'events'));} catch {partial=true;}
  }
  return {games:[...found.values()],partial};
}
export async function GET(request) {
  const u=new URL(request.url), zone=u.searchParams.get('zone') || 'UTC';
  let day; try{day=dayOf(new Date(),zone);}catch{return Response.json({error:'Invalid time zone'},{status:400});}
  const news=u.searchParams.get('kind')==='news';
  const result={day,games:[],stories:[],warnings:[]};
  await Promise.all(Object.keys(leagues).map(async league=>{
    try {
      if(news){
        const articles=await espn(league,'news',{limit:'45'},'articles');
        for(const a of articles){
          const href=a?.links?.web?.href;
          if(typeof href==='string' && href.startsWith('https://') && a.headline)
            result.stories.push({league,href,title:a.headline,date:a.published,ids:(a.categories||[]).filter(c=>c?.teamId).map(c=>String(c.teamId))});
        }
      }else{
        const board=await schedule(league,day,zone);
        result.games.push(...board.games); if(board.partial) result.warnings.push(league);
      }
    } catch {result.warnings.push(league);}
  }));
  return Response.json(result);
}
