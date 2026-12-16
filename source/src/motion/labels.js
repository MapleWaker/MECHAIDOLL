import {en,translate} from '../../templates/locale.js'

// The same names appear in the library and in the editor's phrase vocabulary.
export const clipNames={
  walk:'Walk',run:'Run',jump:'Jump',wave:'Wave',idle:'Idle',
  back:'Backstep',left:'Strafe left',right:'Strafe right',shuffle:'Shuffle',brake:'Brake',turn:'Turn',stepOver:'Step over',
  mechanisms:'Mechanisms',squat:'Squat',sit:'Sit',stand:'Stand',kneel:'Kneel',fold:'Fold',transform:'Transform',
  bounce:'Bounce',side:'Side jump',drop:'Land',hover:'Hover',fly:'Fly',
  reach:'Reach',grasp:'Grasp',carry:'Carry',push:'Push',pull:'Pull',handshake:'Handshake',
  inspect:'Self-test',look:'Look around',sleep:'Sleep',wake:'Wake up',nod:'Nod',shake:'Shake head',
  cheer:'Cheer',curious:'Curious',tired:'Tired',custom:'Custom motion'
}
export const clipName=(id,clip)=>en&&Object.hasOwn(clipNames,id)?clipNames[id]:clip.name

const labels={
  常用:'Basics',移动:'Movement',姿态:'Poses',腾空:'Airborne',互动:'Interaction',神态:'Expression',
  头部:'Head',腰部:'Waist',右肩:'Right shoulder',左肩:'Left shoulder',右肘:'Right elbow',左肘:'Left elbow',
  右腕:'Right wrist',左腕:'Left wrist',右髋:'Right hip',左髋:'Left hip',右膝:'Right knee',左膝:'Left knee',
  右踝:'Right ankle',左踝:'Left ankle',左右转头:'Yaw',俯仰:'Pitch',侧倾:'Roll',转腰:'Twist',前倾:'Lean',
  前摆:'Swing',外展:'Spread',内旋:'Turn in',屈肘:'Bend',旋腕:'Twist',屈腕:'Bend',前抬:'Lift',外旋:'Turn out',
  屈膝:'Bend',抬脚尖:'Toe lift',朝向:'Facing',前掌:'Toes',提肩:'Shrug',拇指:'Thumb',食指:'Index',中指:'Middle',
  无名指:'Ring',小指:'Pinky',后掠:'Sweep',展翼:'Spread',左右:'Lateral',下压:'Lower',前后:'Depth',
  推进器转向:'Thrust angle',喷口瓣甲:'Nozzle petals',平推:'Level',半偏:'Tilt',下偏:'Down',
  羽翼收展:'Feathers',分翼收展:'Split wings',收翼:'Fold',半展:'Half',全展:'Full',收起:'Close',展开:'Open',
  待机:'Idle',跳跃:'Jump',制动:'Braking',侧移:'Strafing',后退:'Reversing',行走:'Walking',奔跑:'Running',
  转向:'Turning',起身:'Rising',失衡:'Falling',稳住重心:'Balancing'
}
export const labelFor=name=>en&&Object.hasOwn(labels,name)?labels[name]:name

const controls={
  选择路面:'Terrain',平地:'Flat',斜坡:'Slope',台阶:'Stairs',矮障:'Hurdle',平移:'Strafe',轻推:'Nudge',
  '保持朝向，侧移或后退':'Move sideways or backward without turning',
  '连续轻推可触发倒地起身':'Nudge twice to trigger a fall and recovery',
  '拖动摇杆移动，推到底奔跑':'Drag to move. Push to the edge to run.',跳跃:'Jump',
  播放:'Play',动作进度:'Motion progress',退出驾驶:'Exit',开启机械声:'Enable mechanical sounds',
  拖动机体摆姿势:'Drag to pose',拖动空白转视角:'Drag the background to orbit',
  '空格 播放 / 暂停':'Space to play or pause','WASD 移动':'WASD to move','Shift 奔跑':'Shift to run','空格 跳跃':'Space to jump',
  动作:'Motion',自由驾驶:'Free drive',关节:'Joints',动作库:'Motion library',关闭动作库:'Close motion library',
  预设:'Presets',自编:'Custom',动作分类:'Motion category',叠加动作:'Motion layers',手臂:'Arms',头部:'Head',
  叠加手臂动作:'Arm layer',叠加头部动作:'Head layer',跟随主动作:'Base motion',
  '边走边挥手，然后点头':'Walk + wave, then nod',用动作名称编排:'Compose using motion names',
  按文字追加关键帧:'Add keyframes from text',关键帧:'Keyframes',撤销编排:'Undo edit',重做编排:'Redo edit',
  关键帧列表:'Keyframe list','摆好姿势或暂停预设，记下第一帧。':'Pose or pause a preset to add a frame.',
  记一帧:'Add frame',用当前姿势更新选中的帧:'Update the selected frame with the current pose',
  更新:'Update',删除当前帧:'Delete selected frame',到下一帧:'Next frame in',循环试播:'Loop preview',
  '追加动作 JSON 或 BVH，导入备份会替换收藏和草稿，可撤销':'Append motion JSON or BVH. A backup replaces saved motions and the draft. You can undo this.',
  导入:'Import','导出动作 JSON':'Export motion JSON',导出:'Export',过渡曲线:'Easing curve',
  过渡方式:'Easing',自动平滑:'Auto smooth',匀速:'Linear',缓入缓出:'Ease in and out',自定贝塞尔:'Custom Bézier',
  调节贝塞尔曲线:'Adjust Bézier curve',起点控制柄:'Start handle',终点控制柄:'End handle',
  动作收藏:'Saved motions',动作名称:'Motion name',收藏:'Save',新建动作:'New motion',备份全部:'Back up all',
  播放速度:'Speed',关节调节:'Joints',关闭关节调节:'Close joints',机械联动:'Mechanisms',选择机构:'Select mechanism',
  按正视图选择关节:'Pick a joint in front view',选择关节:'Select joint',编辑时同步另一侧同名关节:'Mirror the edit on the opposite joint',
  镜像:'Mirror',当前关节归零:'Reset joint','锁住双脚，拖动腰部移动身体':'Lock both feet and drag the waist to move the body',
  锁脚:'Lock',定左手:'Pin left',定右手:'Pin right',恢复站姿:'Reset pose',带动画的模型:'Animated model'
}

export function localizeMotion(){
  if(!en)return
  for(const root of document.querySelectorAll('.motion-only,.drive-only'))translate(root,controls)
  for(const [id,title] of [['lockFeet','Lock both feet'],['pinL','Pin left hand'],['pinR','Pin right hand']]){
    const button=document.getElementById(id)
    button.setAttribute('aria-label',title)
    if(!button.title)button.title=title
  }
}
