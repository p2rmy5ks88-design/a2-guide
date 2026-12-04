const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const game=read('game.html');
// Execute the real classic renderer: every classic entry mode shares this controller.
const main={FAST:false,G:null,NET:{me:'me'},PREF:{xp:0},tok3:[],SQ:[],GROUPS:{},GC:{},cards:[],champ:false,innerWidth:844,
 propsOf:()=>[],isLocalHuman:()=>false,hasLvl:()=>false,esc:String,fmt:String,lvlOf:()=>1,evDef:()=>null,forSale:()=>0,pushState(){},achScan(){},badgeTap(){},
 skylineChampionshipActive(){return this.champ},skylineChampionshipScore:p=>({total:p.score}),netWorth:p=>p.cash,
 el:()=>({style:{setProperty(){}},innerHTML:'',onclick:null})};
main.P=i=>main.G.players[i];main.skylineChampionshipActive=()=>main.champ;
main.$=id=>id==='#roster'?{set innerHTML(v){main.cards=[]},append(d){main.cards.push(d)}}:{style:{setProperty(){}},textContent:''};
vm.createContext(main);vm.runInContext(game.match(/^function standings\(\).*$/m)[0]+'\n'+game.slice(game.indexOf('function renderRoster(){'),game.indexOf('function setPrompt(')),main);
for(const mode of ['solo','pass-and-play','custom','online','origins','championship','duel']){
 main.champ=['championship','duel'].includes(mode);main.G={players:[{id:0,name:'You',cash:500,score:10,col:'red'},{id:1,name:'Mia',cash:900,score:30,col:'blue',ai:true},{id:2,name:'Noah',cash:700,score:20,col:'green',ai:true}],turn:0,round:1,set:{mode:'classic'},own:{}};
 main.G.players.forEach(p=>p.bankrupt=false);
 const before=JSON.stringify(main.G);main.renderRoster();assert.deepEqual(main.cards.map(x=>x.id),['pc1','pc2','pc0'],mode+' leader first');assert.equal(JSON.stringify(main.G),before);
 if(main.champ){main.G.players[0].score=40;main.renderRoster();assert.equal(main.cards[0].id,'pc0','Championship/Duel score outranks a rival with more cash');assert.equal(main.G.players[0].cash,500);}
 main.G.players[0].cash=1500;main.G.players[0].score=40;main.renderRoster();assert.equal(main.cards[0].id,'pc0');
 main.G.players[0].bankrupt=true;main.renderRoster();assert.equal(main.cards.at(-1).id,'pc0');assert.equal(main.G.turn,0);console.log('PASS',mode,'live leaders, eliminated last, seat/turn/save unchanged');
}
// Every Career board now plays on the classic board, so the classic roster above covers them all.
