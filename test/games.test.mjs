import test from 'node:test';
import assert from 'node:assert/strict';
import {dayOf,gameOf,filterGames,samples} from '../lib/games.mjs';
test('evening game falls on the correct Pacific date',()=>assert.equal(dayOf('2026-12-02T03:00Z','America/Los_Angeles'),'2026-12-01'));
test('rank filter preserves an unranked opponent and excludes unranked football and pro leagues',()=>{
  const all=samples('2026-12-01');assert.equal(filterGames(all,'ncaaf',false,'time').length,1);
  assert.equal(filterGames(all,'nhl',false,'time')[0].id,'demo:nhl');
  const ranked=filterGames(all,'',true,'rank'); assert.deepEqual(ranked.map(x=>x.league),['ncaam','ncaaw']);
  assert.equal(ranked[0].teams[1].rank,null);
});
test('skip incomplete events and normalize two teams away first',()=>{
  assert.equal(gameOf(null,'nba'),null);
  const team=(side,id,rank)=>({homeAway:side,team:{id,displayName:id},curatedRank:{current:rank}});
  const event={id:'42',date:'2026-12-02T00:00Z',competitions:[{competitors:[team('home','h',99),team('away','a',25)]}]};
  assert.deepEqual(gameOf(event,'ncaaf').teams.map(t=>[t.id,t.rank]),[['a',25],['h',null]]);
  const spreads = () => gameOf(event,'ncaaf').teams.map(t=>t.spread);
  assert.deepEqual(spreads(),[null,null]);
  const contest = event.competitions[0];
  contest.odds = [{spread:-3.5,homeTeamOdds:{favorite:false}}];
  assert.deepEqual(spreads(),[-3.5,3.5]);
  contest.odds = [{pointSpread:{home:{close:{line:'-7.5'}},away:{close:{line:'+7.5'}}}}];
  assert.deepEqual(spreads(),[7.5,-7.5]);
  contest.odds = [{pointSpread:{home:{close:{line:'PK'}}}}];
  assert.ok(spreads().every(line=>line===0));
});
