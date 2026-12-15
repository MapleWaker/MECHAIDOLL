// These are game balance values. They never change the assembled machine.
export const machines={
  'AY-05':{role:'空中机动',trait:'空中消耗更低，适合长时间悬停',hp:105,speed:52,lift:20,air:.59,slot:0},
  'KX-07':{role:'均衡突击',trait:'远程装备回充时间缩短 25%',hp:130,speed:48,lift:17,reload:.75,slot:0},
  'DS-02':{role:'重装巡航',trait:'双推进器持续推进消耗降低 40%',hp:160,speed:41,lift:15,drain:.6,slot:1},
  'GL-03':{role:'阵地守卫',trait:'装甲最厚，受击后更难倒地',hp:195,speed:36,lift:13,poise:5,slot:0},
  'QF-04':{role:'近战突进',trait:'光刃突进更远，斩击伤害提高 40%',hp:125,speed:50,lift:17,blade:1.4,slot:2},
  'SF-06':{role:'高速游击',trait:'推进极速最高，脉冲弹匣容量增加 50%',hp:95,speed:58,lift:19,clip:1.5,slot:1}
}
export const gear=[
  {name:'弧光束',description:'瞬发单束 · 适合远距离点射',cooldown:.38,damage:37,capacity:6,reload:1.35,range:130},
  {name:'星脉连射',description:'高速连发 · 适合中距离追击',cooldown:.089,damage:11,capacity:24,reload:1.65,range:86},
  {name:'流光刃',description:'近身横斩 · 锁定后可短距突进',cooldown:.7,damage:83,range:7.2}
]
export const modules=[
  {name:'增幅',trait:'攻击 +15%',attack:1.15},
  {name:'轻量',trait:'推进消耗 −25%',drain:.75},
  {name:'装甲',trait:'耐久 +40',hp:40}
]
export const accents=[0x2be8ff,0xff8a32,0xea62ff,0x48ffc1]
export function profile(id,mod){
  const base=machines[id],part=modules[mod]
  return {...base,hp:base.hp+(part.hp||0),attack:part.attack||1,drain:(base.drain||1)*(part.drain||1)}
}
