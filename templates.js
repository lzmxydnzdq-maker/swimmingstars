export const home = `
  <section class="page cinematic-home">
    <div class="home-cinema-stage">
      <div class="hero-grid-lines" aria-hidden="true"></div>
      <div class="hero-orbit-caption" aria-hidden="true">
        <span>ORBITAL ALTITUDE</span>
        <strong>408 KM</strong>
        <i></i>
      </div>

      <div class="cinematic-hero-copy">
        <p class="eyebrow hero-eyebrow"><span></span>EARTH / THE BLUE MARBLE</p>
        <h1 class="cinematic-title">
          <span>越过蓝色</span>
          <em>边界<span>.</span></em>
        </h1>
        <p class="cinematic-intro">
          从一枚悬浮在阳光里的蓝色星球出发。穿过夜面灯火、云海与大气辉光，
          去抵达人类尚未书写名字的深空。
        </p>
        <div class="hero-actions">
          <router-link class="hero-launch" to="/solar-system">
            <span>进入太阳系</span>
            <i>↗</i>
          </router-link>
          <router-link class="hero-ghost" to="/journey">
            <span class="hero-ghost-orbit"></span>
            规划星际航线
          </router-link>
        </div>
      </div>

      <div class="earth-focus-label">
        <span class="focus-corner c1"></span>
        <span class="focus-corner c2"></span>
        <p>EARTH / 01</p>
        <strong>α 北纬 31° 14′</strong>
        <strong>β 东经 121° 29′</strong>
      </div>

      <div class="deep-signal-card">
        <div class="signal-orb"><i></i><b></b><span></span></div>
        <div>
          <p><i></i>DEEP SPACE SIGNAL</p>
          <strong>来自 1,206 光年外的稳定回波</strong>
          <span>KOI-3284.01 · 分析中</span>
        </div>
        <router-link to="/explore" aria-label="进入探索中心">↗</router-link>
      </div>

      <div class="hero-mission-strip">
        <div><span>MISSION</span><strong>ODYSSEY / 07</strong></div>
        <i></i>
        <div><span>VELOCITY</span><strong>7.66 KM/S</strong></div>
        <i></i>
        <div><span>SYSTEM</span><strong>NOMINAL</strong></div>
      </div>

      <div class="hero-scroll">
        <span>SCROLL TO LEAVE ORBIT</span>
        <i><b></b></i>
      </div>
    </div>

    <div class="home-depth-story">
      <div class="story-index">02 / FROM ORBIT TO THE UNKNOWN</div>
      <div class="story-copy">
        <p class="eyebrow"><span></span>A HOME WORTH RETURNING TO</p>
        <h2>所有远行，<br /><em>都从回望地球开始。</em></h2>
        <p>
          大气层之外没有真正的边界。只有越来越远的坐标，
          和始终留在身后的那一束淡蓝微光。
        </p>
        <router-link class="story-link" to="/archive">打开人类宇宙观测档案 <span>↗</span></router-link>
      </div>
      <div class="story-metrics">
        <div><strong>12,742</strong><span>地球直径 / KM</span></div>
        <div><strong>4.54</strong><span>星球年龄 / BILLION YEARS</span></div>
        <div><strong>8.0</strong><span>已探索行星 / PLANETS</span></div>
      </div>
    </div>
  </section>
`;

export const solar = `
  <section class="page cinematic-page solar-cinema">
    <div class="solar-cinema-stage">
      <canvas id="solar-scene-canvas" aria-label="可旋转缩放的三维太阳系"></canvas>
      <div class="scene-vignette" aria-hidden="true"></div>

      <header class="scene-page-heading">
        <p class="eyebrow"><span></span>LOCAL STAR SYSTEM / 4.6 BYA</p>
        <h1>太阳系 <em>轨道全景</em></h1>
        <p>拖拽旋转视角，滚轮缩放。选择行星，镜头将进入它的轨道。</p>
      </header>

      <nav class="planet-rail" aria-label="行星快速选择">
        <button
          v-for="(planet, index) in planets"
          :key="planet.id"
          type="button"
          :class="{ active: selectedPlanet.id === planet.id }"
          @click="selectPlanet(planet)"
        >
          <span>0{{ index + 1 }}</span>
          <i :style="{ '--planet-color': planet.color }"></i>
          <strong>{{ planet.name }}</strong>
          <em>{{ planet.en }}</em>
        </button>
      </nav>

      <aside class="solar-dossier" :key="selectedPlanet.id">
        <div class="dossier-top">
          <span>PLANETARY OBJECT / {{ selectedPlanet.code }}</span>
          <button
            type="button"
            class="favorite-button"
            :class="{ active: isFavorite(selectedPlanet.id) }"
            :aria-label="isFavorite(selectedPlanet.id) ? '取消收藏' : '收藏星球'"
            @click="togglePlanetFavorite(selectedPlanet)"
          >{{ isFavorite(selectedPlanet.id) ? '★' : '☆' }}</button>
        </div>
        <p class="dossier-type">{{ selectedPlanet.type }}</p>
        <h2>{{ selectedPlanet.name }}</h2>
        <span class="dossier-en">{{ selectedPlanet.en }}</span>
        <p class="dossier-description">{{ selectedPlanet.description }}</p>
        <div class="dossier-orbit" aria-hidden="true">
          <i :style="{ '--planet-color': selectedPlanet.color }"></i>
          <span></span><span></span><span></span>
        </div>
        <dl class="dossier-data">
          <div><dt>平均距离</dt><dd>{{ selectedPlanet.distance }}</dd></div>
          <div><dt>公转周期</dt><dd>{{ selectedPlanet.year }}</dd></div>
          <div><dt>表面温度</dt><dd>{{ selectedPlanet.temp }}</dd></div>
          <div><dt>已知卫星</dt><dd>{{ selectedPlanet.moons }}</dd></div>
        </dl>
        <div class="dossier-actions">
          <button type="button" @click="addMission(selectedPlanet.name)">加入任务</button>
          <router-link to="/journey">从这里启程 ↗</router-link>
        </div>
      </aside>

      <div class="scene-controls">
        <button type="button" @click="resetSolarView"><span>⌖</span> 返回全景</button>
        <p>拖拽旋转 · 滚轮缩放 · 点击行星锁定</p>
      </div>

      <div class="scene-telemetry">
        <span>HELIOCENTRIC VIEW</span>
        <span><i></i>LIVE ORBITAL SIMULATION</span>
      </div>
    </div>
  </section>
`;

export const journey = `
  <section class="page cinematic-page journey-cinema">
    <div class="journey-cinema-stage">
      <canvas id="journey-scene-canvas" aria-label="三维飞船与目的地星球"></canvas>
      <div class="scene-vignette" aria-hidden="true"></div>

      <header class="scene-page-heading journey-heading">
        <p class="eyebrow"><span></span>INTERSTELLAR TRANSIT / CURVATURE DRIVE</p>
        <h1>穿越星际 <em>之间</em></h1>
        <p>锁定向导星，校准曲率场。Odyssey 将把光年折叠成可抵达的航线。</p>
      </header>

      <div class="journey-targets" role="group" aria-label="目的地选择">
        <button
          v-for="(place, index) in destinations"
          :key="place.id"
          type="button"
          :class="{ active: selectedDestination.id === place.id }"
          @click="selectDestination(place)"
        >
          <span>0{{ index + 1 }}</span>
          <i :style="{ '--c1': place.colors[0], '--c2': place.colors[1] }"></i>
          <strong>{{ place.name }}</strong>
          <small>{{ place.distance }} LY</small>
        </button>
      </div>

      <aside class="flight-terminal">
        <div class="terminal-topline">
          <span>ODYSSEY / DEEP SPACE VESSEL</span>
          <span><i></i>{{ flightProgress >= 100 ? 'ARRIVED' : isPaused ? 'PAUSED' : isLaunching ? 'IN TRANSIT' : 'READY' }}</span>
        </div>
        <div class="target-lock">
          <span>TARGET LOCKED</span>
          <h2>{{ selectedDestination.name }}</h2>
          <p>{{ selectedDestination.system }} · {{ selectedDestination.type }}</p>
        </div>

        <div class="speed-control">
          <div>
            <span>巡航速度</span>
            <strong>{{ selectedSpeed.label }}</strong>
          </div>
          <div class="speed-options">
            <button
              v-for="speed in speedOptions"
              :key="speed.value"
              type="button"
              :class="{ active: selectedSpeed.value === speed.value }"
              :disabled="isLaunching && !isPaused"
              @click="selectSpeed(speed)"
            >{{ speed.label }}</button>
          </div>
        </div>

        <div class="flight-metrics">
          <div><span>剩余距离</span><strong>{{ remainingDistance }}</strong><small>光年</small></div>
          <div><span>模拟时间</span><strong>{{ simulatedTime }}</strong><small>压缩时钟</small></div>
          <div><span>预计航程</span><strong>{{ estimatedTravelTime }}</strong><small>{{ selectedSpeed.label }}</small></div>
        </div>

        <div class="flight-track">
          <div class="track-label">
            <span>航线推进</span>
            <b>{{ flightProgress.toFixed(1) }}%</b>
          </div>
          <div class="track-line">
            <i :style="{ width: flightProgress + '%' }"></i>
            <span :style="{ left: flightProgress + '%' }"><b></b></span>
          </div>
          <div class="track-ends">
            <span>EARTH</span>
            <span>{{ selectedDestination.name }}</span>
          </div>
        </div>

        <div class="flight-actions">
          <button class="flight-primary" type="button" @click="toggleFlight">
            {{ flightProgress >= 100 ? '重新模拟' : isPaused ? '继续航行' : isLaunching ? '暂停航行' : '启动曲率引擎' }}
          </button>
          <button class="flight-reset" type="button" :disabled="flightProgress === 0" @click="resetFlight">重置</button>
        </div>
        <p class="flight-footnote"><i></i> 航程为可视化模拟，速度与距离用于比较不同目的地。</p>
      </aside>

      <div class="journey-coordinates">
        <span>SHIP POSITION / 0.92 AU</span>
        <span>WARP CORRIDOR / STABLE</span>
        <span>HULL INTEGRITY / 99.8%</span>
      </div>
    </div>
  </section>
`;

export const archive = `
  <section class="page cinematic-page archive-cinema">
    <div class="archive-cinema-stage">
      <canvas id="archive-scene-canvas" aria-label="可旋转缩放的三维星系档案地图"></canvas>
      <div class="scene-vignette" aria-hidden="true"></div>

      <header class="archive-cinema-header">
        <div>
          <p class="eyebrow"><span></span>COSMIC ARCHIVE / MILKY WAY</p>
          <h1>宇宙档案 <em>导航星图</em></h1>
        </div>
        <div class="archive-search">
          <label for="archive-query">检索星体、星云、编号或星座</label>
          <div>
            <input id="archive-query" v-model="archiveQuery" type="search" placeholder="输入深空目标…" />
            <span>⌕</span>
          </div>
        </div>
      </header>

      <div class="archive-filter-rail">
        <span>OBJECT CLASS</span>
        <button
          v-for="filter in archiveFilters"
          :key="filter"
          type="button"
          :class="{ active: activeArchiveFilter === filter }"
          @click="activeArchiveFilter = filter"
        >{{ filter }}</button>
      </div>

      <nav class="archive-navigator" aria-label="星图目标">
        <div class="navigator-title">
          <span>NAVIGATION BEACONS</span>
          <b>{{ filteredArchive.length.toString().padStart(2, '0') }}</b>
        </div>
        <button
          v-for="item in filteredArchive"
          :key="item.id"
          type="button"
          :class="{ active: selectedArchive.id === item.id }"
          @click="selectArchive(item)"
        >
          <span>{{ item.code }}</span>
          <strong>{{ item.name }}</strong>
          <small>{{ item.distance }}</small>
          <i :style="{ background: item.colors[0] }"></i>
        </button>
        <p v-if="!filteredArchive.length">当前筛选下没有可导航目标。</p>
      </nav>

      <aside class="archive-dossier" :key="selectedArchive.id">
        <div class="archive-dossier-top">
          <span>{{ selectedArchive.code }}</span>
          <span>{{ selectedArchive.type }}</span>
        </div>
        <p class="archive-distance">{{ selectedArchive.distance }} · {{ selectedArchive.constellation }}</p>
        <h2>{{ selectedArchive.name }}</h2>
        <em>{{ selectedArchive.en }}</em>
        <p>{{ selectedArchive.summary }}</p>
        <ul>
          <li v-for="fact in selectedArchive.facts" :key="fact">{{ fact }}</li>
        </ul>
        <div class="archive-dossier-actions">
          <button type="button" @click="toggleArchiveFavorite(selectedArchive)">
            {{ isFavorite(selectedArchive.id) ? '★ 已收藏' : '☆ 收藏目标' }}
          </button>
          <button type="button" @click="openArchive(selectedArchive)">打开完整档案 ↗</button>
        </div>
      </aside>

      <div class="archive-map-legend">
        <span><i></i>可交互目标</span>
        <span>拖拽旋转星系 · 滚轮缩放</span>
        <button type="button" @click="resetArchiveView">⌖ 银河全景</button>
      </div>
    </div>
  </section>
`;

export const explore = `
  <section class="page cinematic-page explore-cinema">
    <div class="explore-terminal-shell">
      <header class="explore-terminal-header">
        <div>
          <p class="eyebrow"><span></span>PERSONAL DEEP-SPACE TERMINAL</p>
          <h1>探索终端 <em>ODY-07</em></h1>
        </div>
        <div class="terminal-status">
          <span><i></i>量子链路在线</span>
          <strong>{{ currentClock }}</strong>
          <small>UTC +08:00 / 太阳同步轨道</small>
        </div>
      </header>

      <div class="terminal-grid">
        <section class="terminal-module holo-module">
          <div class="module-label"><span>PLANETARY LINK</span><b>LIVE</b></div>
          <canvas id="explore-holo-canvas" aria-label="旋转的全息地球"></canvas>
          <div class="holo-caption">
            <span>EARTH / HIGH ORBIT</span>
            <strong>深空遥测链路</strong>
            <p>阵列同步率 99.8% · 延迟 0.36s</p>
          </div>
          <div class="scan-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        </section>

        <section class="terminal-module commander-module">
          <div class="module-label"><span>EXPLORER ID</span><b>CMDR-2087</b></div>
          <div class="commander-profile">
            <div class="profile-orbit"><span>07</span><i></i><b></b></div>
            <div>
              <p>深空探索员</p>
              <h2>ODYSSEY VII</h2>
              <span>星际导航 · 天体观测 · 曲率飞行</span>
            </div>
          </div>
          <div class="explorer-progress">
            <div><span>宇宙探索进度</span><strong>{{ explorationProgress }}%</strong></div>
            <i><b :style="{ width: explorationProgress + '%' }"></b></i>
          </div>
          <div class="commander-stats">
            <div><strong>{{ favorites.length }}</strong><span>收藏目标</span></div>
            <div><strong>{{ browsingHistory.length }}</strong><span>浏览记录</span></div>
            <div><strong>{{ travelRecords.length }}</strong><span>航行记录</span></div>
          </div>
        </section>

        <section class="terminal-module mission-module">
          <div class="module-label"><span>ACTIVE MISSION</span><b>ODY-047</b></div>
          <p class="mission-system">TRAPPIST-1 SYSTEM / 40.7 LY</p>
          <h2>寻找第二颗淡蓝点</h2>
          <p>在 TRAPPIST-1e 大气层中识别水汽、甲烷与氧气光谱信号。</p>
          <div class="mission-objective">
            <span>光谱校准</span><span>大气采样</span><span>信号复核</span>
          </div>
          <div class="mission-progress-row">
            <span>MISSION PROGRESS</span><i><b style="width: 68%"></b></i><strong>68%</strong>
          </div>
        </section>

        <section class="terminal-module achievements-module">
          <div class="module-label"><span>ACHIEVEMENTS</span><b>{{ earnedAchievements }}/4</b></div>
          <div class="achievement-grid">
            <div v-for="achievement in achievements" :key="achievement.id" :class="{ earned: achievement.earned }">
              <span>{{ achievement.icon }}</span>
              <div><strong>{{ achievement.title }}</strong><small>{{ achievement.description }}</small></div>
            </div>
          </div>
        </section>

        <section class="terminal-module favorites-module">
          <div class="module-label"><span>FAVORITE OBJECTS</span><b>{{ favorites.length }}</b></div>
          <div v-if="favorites.length" class="favorite-list">
            <div v-for="item in favorites.slice(0, 4)" :key="item.id">
              <i :style="{ '--item-color': item.color || '#8edcff' }"></i>
              <div><strong>{{ item.name }}</strong><span>{{ item.type }}</span></div>
              <button type="button" aria-label="取消收藏" @click="removeFavorite(item.id)">×</button>
            </div>
          </div>
          <div v-else class="terminal-empty">
            <span>☆</span>
            <p>在太阳系或宇宙档案中收藏目标，它们会出现在这里。</p>
          </div>
        </section>

        <section class="terminal-module activity-module">
          <div class="module-label"><span>EXPLORER LOG</span><b>AUTO SAVED</b></div>
          <div class="activity-tabs">
            <button type="button" :class="{ active: activityTab === 'history' }" @click="activityTab = 'history'">浏览记录</button>
            <button type="button" :class="{ active: activityTab === 'travel' }" @click="activityTab = 'travel'">旅行记录</button>
            <button type="button" :class="{ active: activityTab === 'sky' }" @click="activityTab = 'sky'">观测窗口</button>
          </div>
          <div v-if="activityTab === 'history'" class="activity-list">
            <div v-for="entry in browsingHistory.slice(0, 5)" :key="entry.id + entry.time">
              <span>{{ entry.time }}</span><i></i><strong>{{ entry.name }}</strong><small>{{ entry.type }}</small>
            </div>
            <p v-if="!browsingHistory.length">开始探索后，浏览记录会自动保存在本机。</p>
          </div>
          <div v-else-if="activityTab === 'travel'" class="activity-list">
            <div v-for="entry in travelRecords.slice(0, 5)" :key="entry.id">
              <span>{{ entry.date }}</span><i></i><strong>{{ entry.name }}</strong><small>{{ entry.speed }} · 已完成</small>
            </div>
            <p v-if="!travelRecords.length">完成一次星际航线模拟后，这里会出现航行记录。</p>
          </div>
          <div v-else class="observation-list">
            <div v-for="event in observations" :key="event.time">
              <span>{{ event.time }}</span><i :style="{ background: event.color }"></i>
              <div><strong>{{ event.title }}</strong><small>{{ event.meta }}</small></div>
              <b>{{ event.tag }}</b>
            </div>
          </div>
        </section>
      </div>

      <footer class="terminal-footer">
        <span>ODYSSEY CENTRAL / PERSONAL EXPLORATION TERMINAL</span>
        <span>LOCAL MEMORY <i></i> SYNCHRONIZED</span>
      </footer>
    </div>
  </section>
`;

export default { home, solar, journey, archive, explore };
