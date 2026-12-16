export const icon=name=>LAB_ICONS[name]
export const markup=(brand,pkg)=>`
  <div class="r-head">
    <a class="r-brand" href="./" aria-label="返回首页">${brand}</a>
    <div class="r-divider"></div><span class="r-lab">实体装配 <small>实验</small></span>
    <div class="r-modes">${[['assemble','blocks','组装台'],['inspect','scan','接口检查'],['exercise','orbit','关节试动']].map(([key,i,label])=>`<button data-mode="${key}">${icon(i)}${label}</button>`).join('')}</div>
    <button class="r-link" id="r-check" title="查看数字样机核验报告">${icon('shield-check')}<span>核验</span></button>
    <button class="r-link" id="r-export" aria-expanded="false" title="导出与导入">${icon('download')}<span>导出</span></button>
    <a href="./v4-001.html" class="r-return" aria-label="返回工作台">${icon('arrow-left')}<span>返回工作台</span></a>
    <div class="r-pop" id="r-menu" hidden>
      <button data-save="glb">${icon('box')} 整机与装配动画 <em>GLB</em></button>
      <button data-save="csv">${icon('table-2')} 尺寸与装配表 <em>CSV</em></button>
      <button data-save="stl">${icon('component')} 选中实体 <em>STL</em></button>
      <hr>
      <button data-save="json">${icon('save')} 保存进度 <em>JSON</em></button>
      <button data-save="load">${icon('folder-open')} 导入进度 <em>JSON</em></button>
    </div>
    <input type="file" id="r-file" hidden accept=".json,application/json">
  </div>
  <div class="r-body">
    <div id="r-left" class="r-panel">
      <div class="r-lists">
        <div class="r-panel-head">装配清单 <output id="r-total"></output><button class="r-close" aria-label="关闭清单">${icon('x')}</button></div>
        <label class="r-search">${icon('search')}<input type="search" id="r-query" placeholder="搜编号或名称" autocomplete="off"></label>
        <div class="r-filters"><button data-filter="all">全部</button><button data-filter="frame">骨架 <b>${pkg.count}</b></button><button data-filter="shell">外装 <b>${pkg.parts.length-pkg.count}</b></button></div>
      </div>
      <div class="r-tree" id="r-tree"></div>
      <div class="r-legend"><i></i> 已装 <i></i> 可装 <i></i> 待前置件</div>
    </div>
    <div id="r-middle">
      <div class="r-stage">
        <div class="r-base" hidden></div>
        <canvas id="r-model" tabindex="0" aria-label="白隼 R03 实体装配视图"></canvas>
        <div id="r-anchors" hidden></div>
        <div class="r-mark"><div><i></i> V4-001　/　R03</div><strong>白隼</strong> <em>GYRFALCON</em><small>160 MM</small></div>
        <svg id="r-support" aria-hidden="true" hidden><polygon/><path/><circle r="6"/><circle r="4"/></svg>
        <div id="r-section-key" hidden></div><span id="r-contact" hidden></span><div id="r-load" hidden></div>
        <div class="r-leader" hidden><svg><path/><circle r="4"/></svg><b></b></div>
        <div class="r-view">
          ${[['iso','home','复位'],['front','square','正'],['side','square','侧'],['back','square','背'],['top','square','顶']].map(([v,i,t])=>`<button data-view="${v}" title="${t==='复位'?'恢复默认视角':t+'视图'}">${t==='复位'?icon(i):t}</button>`).join('')}
        </div>
        <div class="r-tools">
          <button id="r-find" title="定位选中零件">${icon('focus')}</button>
          <button id="r-in" title="放大">${icon('plus')}</button>
          <button id="r-out" title="缩小">${icon('minus')}</button>
        </div>
        <div id="r-toast" role="status"></div>
        <button id="r-fixture" hidden></button>
        <span id="r-progress" hidden></span>
      </div>
      <div class="r-dock">
        <div id="r-assembly">
          <div class="r-dock-row">
            <button data-preset="start" title="仅保留胸腔主架">${icon('rotate-ccw')}从头拼装</button>
            <button data-preset="frame">${icon('bone')}裸架</button>
            <button data-preset="all">${icon('box')}整机</button>
            <button id="r-sites" title="显示当前可装入的安装座">${icon('scan')}安装位</button>
            <i></i>
            <button id="r-undo" title="撤销装配">${icon('undo-2')}</button>
            <button id="r-redo" title="重做装配">${icon('redo-2')}</button>
          </div>
          <div class="r-bar">
            <button id="r-prev" title="退一步">${icon('skip-back')}</button>
            <button id="r-play" title="播放装配"></button>
            <button id="r-next" title="装下一件">${icon('skip-forward')}</button>
            <input type="range" id="r-range" aria-label="按顺序拼装" min="1" max="${pkg.parts.length}">
            <output id="r-counter"></output>
          </div>
        </div>
        <div id="r-inspect" hidden>
          <div class="r-dock-row"><strong id="r-fit-title"></strong><i></i><button id="r-section">${icon('slice')}剖开</button><button id="r-insert"></button></div>
          <div class="r-bar"><span>取出</span><input type="range" id="r-travel" aria-label="试合行程" min="0" max="100"><span>就位</span><output id="r-gap"></output></div>
        </div>
        <div id="r-exercise" hidden>
          <div class="r-dock-row"><strong id="r-axis-title"></strong><i></i><button id="r-cam" title="剖开查看前裙与大腿甲的接触" hidden>剖面</button><button id="r-weight" title="重心与支承面">重心</button><button id="r-release" title="用工装固定胸梁，让关节在重力下转动">松手</button><button id="r-neutral">归零</button><button id="r-cycle"></button></div>
          <div class="r-bar"><span id="r-low"></span><input type="range" id="r-angle" aria-label="试动角度" step=".5"><span id="r-high"></span><output id="r-deg"></output></div>
        </div>
      </div>
    </div>
    <div id="r-right" class="r-panel">
      <div id="r-info">
        <div class="r-part-top"><code id="r-code"></code><b id="r-status"></b><button class="r-close" aria-label="关闭详情">${icon('x')}</button></div>
        <h2 id="r-name"></h2>
        <div class="r-thumb">
          <canvas id="r-mini" width="560" height="310" aria-label="拖动旋转选中零件"></canvas>
          <button id="r-flip" title="翻到另一面">${icon('rotate-3d')}</button>
        </div>
        <div id="r-brake" class="r-sim" hidden>
          <label for="r-preload">每面压紧力假设 <output id="r-force"></output></label>
          <input type="range" id="r-preload" min="0" max="6" step=".1" value="0">
          <div id="r-friction"></div>
          <small id="r-capacity"></small>
        </div>
        <div id="r-description"></div>
        <button id="r-follow" hidden>${icon('slice')} 查看前裙随动</button>
      </div>
      <div id="r-operation"><div id="r-reasons"></div><button id="r-refit" hidden></button><button class="r-primary" id="r-action"></button></div>
    </div>
    <div class="r-phone">
      <button data-sheet="left" aria-label="清单">${icon('list')}<span>清单</span></button>
      <button data-sheet="right" id="r-picked"></button>
      <button id="r-mobile-act"></button>
    </div>
    <div id="r-shade" hidden></div>
  </div>
  <dialog id="r-report"><form method="dialog"><button aria-label="关闭核验报告">${icon('x')}</button></form><h2>数字样机核验</h2><div id="r-report-body"></div></dialog>
`
