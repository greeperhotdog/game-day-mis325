export const leagues = {nfl:'NFL',nba:'NBA',nhl:'NHL',ncaaf:'College football',ncaam:"Men’s college hoops",ncaaw:"Women’s college hoops"};
export const paths = {nfl:'football/nfl',nba:'basketball/nba',nhl:'hockey/nhl',ncaaf:'football/college-football',ncaam:'basketball/mens-college-basketball',ncaaw:'basketball/womens-college-basketball'};
export function dayOf(date, zone) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(date));
}
function spreadValue(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const line = value.trim();
  if (/^(pk|pick'em|pickem)$/i.test(line)) return 0;
  return /^[+-]?\d+(\.\d+)?$/.test(line) ? Number(line) : null;
}

export function gameOf(event, league) {
  const contest = event?.competitions?.[0], date = event?.date || contest?.date;
  const competitors = contest?.competitors;
  if (!event?.id || !Number.isFinite(Date.parse(date)) || !Array.isArray(competitors)) return null;
  const odds = contest.odds?.[0];
  const homeSpread = spreadValue(odds?.pointSpread?.home?.close?.line);
  const awaySpread = spreadValue(odds?.pointSpread?.away?.close?.line);
  const postedSpread = spreadValue(odds?.spread);
  const fallbackHomeSpread = postedSpread !== null && typeof odds?.homeTeamOdds?.favorite === 'boolean'
    ? Math.abs(postedSpread) * (odds.homeTeamOdds.favorite ? -1 : 1)
    : postedSpread;
  const pairedHomeSpread = homeSpread ?? (awaySpread === null ? fallbackHomeSpread : -awaySpread);
  const teams = ['away','home'].map(side => {
    const entry = competitors.find(c => c?.homeAway === side);
    if (!entry?.team?.displayName || !entry.team.id) return null;
    const rank = Number(entry.curatedRank?.current ?? entry.team.curatedRank?.current);
    const spread = side === 'home' ? pairedHomeSpread : awaySpread ?? (pairedHomeSpread === null ? null : -pairedHomeSpread);
    return {id:String(entry.team.id),name:entry.team.displayName,score:entry.score ?? '–',spread,
      rank:league.startsWith('ncaa') && Number.isInteger(rank) && rank>=1 && rank<=25 ? rank:null};
  });
  if (teams.includes(null)) return null;
  const status = event.status?.type || contest.status?.type || {};
  return {id:league+':'+event.id,league,date,teams,state:status.state || 'pre',detail:status.shortDetail || status.description || 'Scheduled'};
}
export function filterGames(games, league, ranked, order) {
  const best = g => Math.min(...g.teams.map(t => t.rank || 99));
  return games.filter(g => (!league || g.league===league) && (!ranked || best(g)<=25))
    .sort((a,b) => (order==='rank' ? best(a)-best(b):0) || Date.parse(a.date)-Date.parse(b.date) || a.id.localeCompare(b.id));
}
export function samples(day) {
  const pairs={nfl:['Chiefs','Bills'],nba:['Lakers','Celtics'],ncaaf:['Ohio State','Michigan'],ncaam:['Duke','North Carolina'],ncaaw:['UConn','South Carolina'],nhl:['Kraken','Canucks']};
  return Object.entries(pairs).map(([league,teams],i)=>({id:'demo:'+league,league,date:day+'T18:00:00',state:i<2?'in':'pre',detail:i<2?'Sample · in progress':'Sample · scheduled',
    teams:teams.map((name,j)=>({id:league+j,name,rank:(league==='ncaam'||league==='ncaaw')&&!j?i:null,score:league==='nhl'?1+j:10+i+j,spread:(j ? -1 : 1)*(league==='nhl'?1.5:i+2.5)}))}));
}
