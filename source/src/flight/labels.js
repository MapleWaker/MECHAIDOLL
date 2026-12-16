import {en,translate} from '../../templates/locale.js'

const controls={
  穿环训练:'Rings',开启声音:'Enable sound',关闭声音:'Mute sound','回到起点 · R':'Restart · R',
  '暂停与操作说明 · P':'Pause and controls · P',返回工作台:'Back to workbench',
  推进:'Boost',高度:'Alt.',航环与平台方位图:'Ring and platform map',
  移动:'Move',空格:'Space',按住升空:'Hold to rise',升空:'Rise',下降:'Dive',鼠标:'Mouse',转向:'Turn',释放鼠标:'Release mouse',
  移动摇杆:'Move joystick',训练暂停:'Flight paused',
  '依次穿过 8 道橙色航环，或在场内自由试飞。穿环补充推进能量，落地后自动回充。':
    'Fly through the eight orange rings in order or explore the arena. Cross a ring or land to recharge.',
  '移动，连按两次短冲':'Move. Double-tap to dash.',
  '轻点短冲，按住持续推进':'Tap to dash. Hold to boost.',
  '轻点跳跃，长按升空，松开悬停':'Tap to jump. Hold to rise and release to hover.',
  '取消悬停，按住快速下降':'Stop hovering. Hold to dive.',
  '鼠标 / 方向键':'Mouse / arrows',
  '移动鼠标转向，Esc 释放鼠标，F 重新捕获':'Move to turn. Press Esc to release the mouse or F to capture it.',
  '回到起点 / 暂停或继续':'Restart / Pause or resume',
  '左手摇杆移动，右手拖动转向。按住升空再松开即可悬停，左手推动摇杆时可同时按住推进。':
    'Move with the left stick. Drag on the right to turn. Hold Rise, then release to hover. Hold Boost while moving to accelerate.',
  继续试飞:'Resume flight',拖动旋转机体:'Drag to rotate the model','‹   返回工作台':'‹   Back to workbench',
  'MECHAIDOLL　/　单人出击':'MECHAIDOLL　/　SOLO',
  空中机动:'Agile',均衡突击:'Balanced',重装巡航:'Heavy',高速游击:'Fast',
  '空中消耗更低，适合长时间悬停':'Uses less energy in the air for longer hovers.',
  '远程装备回充时间缩短 25%':'Ranged gear takes 25% less time to recharge.',
  '双推进器持续推进消耗降低 40%':'Twin thrusters use 40% less energy while boosting.',
  '推进极速最高，脉冲弹匣容量增加 50%':'Highest boost speed and 50% more pulse capacity.',
  耐久:'HP',爬升:'Climb',起始装备:'Starting gear',局内可切换:'Switch during play',强化组件:'Upgrade',
  增幅:'Power',轻量:'Light',装甲:'Armor','攻击 +15%':'Power +15%','推进消耗 −25%':'Cost −25%','耐久 +40':'HP +40',
  能量配色:'Energy color',冰蓝:'Ice blue',琥珀:'Amber',紫晶:'Amethyst',薄荷:'Mint',
  'AI 对战':'AI battle','90 秒　›':'90 s ›',射击练习:'Target practice',试飞:'Flight',穿环训练或自由飞行:'Ring course or free flight',
  '对战限 3 次出击，击败 12 架。练习无反击，试飞可穿环。':
    'Defeat 12 drones in three lives. Practice on passive targets or fly through the rings.',
  得分:'Score',巡游:'Scout',重卫:'Guard',飞梭:'Dart',
  '移动鼠标转向　左键攻击　右键锁定　Q 切换目标　1–3 换装　P 暂停　Esc 释放鼠标':
    'Mouse to turn · Left click to attack · Right click to lock · Q to cycle · 1–3 for gear · P to pause · Esc to release',
  '再来一局　›':'Play again ›',返回整备:'Back to loadout',攻击:'Attack',锁定:'Lock',换目标:'Cycle',
  '左键或 J 攻击，右键或 E 锁定与解除，Q 切换目标。数字 1–3 或滚轮换装。按 F 切换鼠标捕获。':
    'Left click or J to attack. Right click or E to toggle lock. Q cycles targets. Switch gear with 1–3 or the wheel. F toggles mouse capture.',
  '触屏点下方装备切换，按住攻击可连续出招。':'Tap a gear slot to switch. Hold Attack to repeat.'
}

const labels={
  ...controls,
  回充中:'Charging',能量耗尽:'Empty',俯冲:'Dive',高速推进:'Boost',巡航:'Cruise',悬停:'Hover',腾空:'Air',待机:'Idle',
  弧光束:'Arc beam',星脉连射:'Pulse',流光刃:'Blade',
  '瞬发单束 · 适合远距离点射':'Instant beam for long-range shots.',
  '高速连发 · 适合中距离追击':'Rapid pulses for mid-range pursuit.',
  '近身横斩 · 锁定后可短距突进':'Close-range slash. Lock on to dash a short distance.',
  '90 秒内击败 12 架训练机，失去 3 条命则失败。每击败 4 架提升一次难度。':
    'Defeat 12 drones in 90 seconds before losing three lives. Difficulty increases every four drones.',
  '练习模式无时间限制，训练机不会还击。':'Take your time. Training drones do not fire back.',
  战斗暂停:'Battle paused',继续战斗:'Resume battle','重新开始 / 暂停或继续':'Restart / Pause or resume',
  '重新开始 · R':'Restart · R',胜利:'Victory',挑战失败:'Defeat',已完成全部三阶段挑战:'All three stages complete',
  出击次数用尽:'Out of lives',时间到:'Time is up',击败:'Defeated',用时:'Time',命中率:'Accuracy',
  蓄力:'Charge','失衡 · 恢复中':'Recovering',保护中:'Shielded',击破:'Defeated',未发现目标:'No target',
  目标被遮挡:'Target obscured',靠近目标后突进:'Move closer to dash','已锁定　·　Q 切换':'Locked · Q to cycle',
  '自由瞄准　·　右键锁定':'Free aim · Right click to lock'
}

export const labelFor=name=>en&&Object.hasOwn(labels,name)?labels[name]:name
export const localizePanel=panel=>translate(panel,controls)
