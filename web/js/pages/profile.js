/* ---------------- 组件：我的 ---------------- */
const MeView = {
  components: { MyTradesPanel },
  template: `
  <div class="container profile-page">
    <header class="card profile-card" v-if="me.id">
      <div class="profile-overview">
        <div class="profile-identity"><span class="avatar">{{ (me.nickname || me.name || '同学').slice(0,1) }}</span><div><h1>{{ me.nickname || me.name }}的书架</h1><p><span>{{ me.college || '校园书友' }}</span><span>学号 {{ me.student_no }}</span><span class="tag" :class="levelClass(me.credit_level)">{{ me.credit_level }}</span></p></div></div>
        <div class="profile-account-actions">
          <a class="btn profile-share" href="#/publish"><ui-icon name="plus" :size="18"/>再分享一本好书</a>
          <a class="btn profile-admin-entry" v-if="isStaff" href="#/admin"><ui-icon name="shield" :size="17"/>管理后台<ui-icon name="arrow" :size="15"/></a>
          <button class="btn profile-logout" @click="logout"><ui-icon name="logout" :size="17"/>退出登录</button>
        </div>
      </div>
      <div class="profile-stats" aria-label="个人数据">
        <button class="stat-tile" @click="selectTab('listings')"><span class="stat-icon"><ui-icon name="book" :size="20"/></span><span><span class="stat-num">{{ me.on_sale_count }}</span><span class="stat-label">在架好书</span></span><ui-icon name="chevron" :size="14"/></button>
        <button class="stat-tile" @click="selectTab('trades')"><span class="stat-icon"><ui-icon name="order" :size="20"/></span><span><span class="stat-num">{{ me.deal_count }}</span><span class="stat-label">完成交易</span></span><ui-icon name="chevron" :size="14"/></button>
        <button class="stat-tile" :class="{alert: unread > 0}" @click="selectTab('msgs')"><span class="stat-icon"><ui-icon name="message" :size="20"/></span><span><span class="stat-num">{{ unread }}</span><span class="stat-label">未读消息</span></span><ui-icon name="chevron" :size="14"/></button>
        <button class="stat-tile" @click="selectTab('credit')"><span class="stat-icon"><ui-icon name="star" :size="20"/></span><span><span class="stat-num">{{ me.credit_score }}</span><span class="stat-label">信用积分</span></span><ui-icon name="chevron" :size="14"/></button>
      </div>
    </header>

    <div v-if="loading && !me.id" class="card profile-initial-loading" role="status">正在整理你的书架…</div>
    <div v-else-if="!me.id" class="card empty"><p>暂时无法加载个人资料</p><button class="btn ghost" @click="load">重新加载</button></div>
    <div v-else class="profile-layout"><aside class="profile-sidebar"><nav class="profile-menu" aria-label="个人中心"><button v-for="item in menuItems" :key="item.id" :class="{active: tab===item.id, 'profile-menu-divider':item.id==='credit'}" :aria-current="tab===item.id ? 'page' : null" @click="selectTab(item.id)"><ui-icon :name="item.icon" :size="18"/><span>{{ item.label }}</span><span v-if="menuCount(item.id)>0" class="profile-menu-count">{{ menuCount(item.id) }}</span><ui-icon v-else name="chevron" :size="13" class="profile-menu-arrow"/></button></nav></aside><section class="profile-content" aria-labelledby="profile-section-title" :aria-busy="loading"><div class="profile-content-heading"><h2 id="profile-section-title">{{ tabTitles[tab] }}<span v-if="sectionCount!==null" class="profile-section-count">{{ sectionCount }}</span></h2><span v-if="loading" class="profile-sync" role="status">更新中…</span></div>

    <my-trades-panel v-if="tab==='trades'" @changed="load"/>

    <div class="card profile-list" v-if="tab==='listings'">
      <div v-if="!dash.listings.length" class="empty profile-empty"><ui-icon name="book" :size="36"/><h3>书架还空着</h3><p>把闲置教材分享给需要的同学。</p><a class="btn ghost" href="#/publish">发布第一本书<ui-icon name="plus" :size="16"/></a></div>
      <div class="order-item" v-for="l in dash.listings" :key="l.id">
        <div class="profile-book-row"><book-cover :title="l.title || l.book_title || '校园教材'" :src="l.images?.[0] || l.cover || ''" :fallback-src="l.cover || ''"/><div>
        <div class="row"><b>{{ l.title || l.book_title }}</b><span class="tag" :class="{'profile-status-active':l.status==='on_sale',gray:l.status==='off_shelf'}">{{ LISTING_STATUS[l.status] || l.status }}</span></div>
        <div class="profile-book-meta"><strong>¥{{ fmtPrice(l.price) }}</strong><span>{{ l.condition_level }}</span><span>浏览 {{ l.view_count }}</span></div>
        <div class="row" style="margin-top:6px">
          <span class="muted" style="font-size:12px">{{ l.created_at ? l.created_at.slice(0,10) : '' }}</span>
          <span class="profile-row-actions">
            <button class="btn small ghost" :disabled="busy" v-if="l.status==='on_sale'" @click="act(l,'off_shelf')">下架</button>
            <button class="btn small ghost" :disabled="busy" v-if="l.status==='off_shelf'" @click="act(l,'on_shelf')">上架</button>
            <button class="btn small ghost" :disabled="busy" @click="act(l,'refresh')">刷新</button>
            <button class="btn small ghost" :disabled="busy" style="color:var(--danger)" v-if="!['sold','reserved'].includes(l.status)" @click="delListing(l)">删除</button>
          </span>
        </div>
        </div></div>
      </div>
    </div>

    <div class="card profile-list" v-if="tab==='wanteds'">
      <div v-if="!dash.wanteds.length" class="empty profile-empty"><ui-icon name="search" :size="36"/><h3>还没有求购记录</h3><a class="btn ghost" href="#/market">去集市找书<ui-icon name="arrow" :size="16"/></a></div>
      <div class="order-item" v-for="w in dash.wanteds" :key="w.id">
        <div class="row"><b>{{ w.book_title }}</b><span class="tag">{{ w.status==='open' ? '正在寻找' : '已结束' }}</span></div>
        <div class="row" style="margin-top:6px">
          <span class="muted" style="font-size:12px">成色下限 {{ w.min_condition }} · 心理价位 ¥{{ w.max_price }}</span>
          <button class="btn small ghost" :disabled="busy" style="color:var(--danger)" @click="delWanted(w)">删除</button>
        </div>
      </div>
    </div>

    <div class="card profile-list" v-if="tab==='favs'">
      <div v-if="!favs.length" class="empty profile-empty"><ui-icon name="heart" :size="36"/><h3>还没有收藏的好书</h3><a class="btn ghost" href="#/market">逛逛集市<ui-icon name="arrow" :size="16"/></a></div>
      <div class="order-item" v-for="f in favs" :key="f.book_id">
        <div class="row"><a class="profile-book-link" :href="'#/book/'+f.book_id">{{ f.title }}</a><span class="tag">{{ f.on_sale }} 本在架</span></div>
        <div class="row" style="margin-top:6px">
          <span></span>
          <button class="btn small ghost" :disabled="busy" style="color:var(--danger)" @click="unfav(f)">取消收藏</button>
        </div>
      </div>
    </div>

    <div class="card profile-settings" v-if="tab==='settings'"><h3>账号与隐私</h3><dl class="profile-account-details"><div><dt>学号 / 工号</dt><dd>{{ me.student_no }}</dd></div><div><dt>所属学院</dt><dd>{{ me.college || '未填写' }}</dd></div><div><dt>信用等级</dt><dd>{{ me.credit_level }}</dd></div></dl><p class="muted">交易确认前，对方无法查看完整联系方式。</p><a class="text-link" href="./user-agreement.html" target="_blank" rel="noopener">查看用户协议 <ui-icon name="arrow" :size="16"/></a><div class="profile-wechat"><div><h3>微信绑定</h3><p class="muted">{{ wx.bound ? '已绑定：'+wx.nickname : '未绑定微信' }}</p></div><div v-if="!wx.bound" class="profile-binding-controls"><label class="sr-only" for="profile-wx-code">微信授权码</label><input id="profile-wx-code" v-model="wxCode" placeholder="输入授权码"/><button class="btn small ghost" :disabled="busy" @click="bindWechat">绑定</button></div><button v-else class="btn small ghost" :disabled="busy" @click="unbindWechat">解绑</button></div></div>

    <div class="card profile-list" v-if="tab==='credit'">
      <h3>信用分 {{ credit.score }}（<span class="tag" :class="levelClass(credit.level)">{{ credit.level }}</span>）</h3>
      <div v-if="!credit.logs.length" class="empty">暂无信用记录</div>
      <div class="order-item" v-for="(c, i) in credit.logs" :key="i">
        <div class="row"><span>{{ c.reason }}</span><span :style="c.delta>=0 ? 'color:var(--brand)' : 'color:var(--danger)'">{{ c.delta>=0?'+':'' }}{{ c.delta }}</span></div>
        <div class="muted" style="font-size:12px">变动后 {{ c.score_after }} 分 · {{ c.created_at ? c.created_at.slice(0,10) : '' }}</div>
      </div>
    </div>

    <div class="card profile-list" v-if="tab==='msgs'">
      <div class="row" style="margin-bottom:8px">
        <b>站内消息</b>
        <span class="profile-row-actions">
          <button class="btn ghost small" v-if="msgs.some(m=>!m.is_read)" @click="readAll">全部标为已读</button>
          <button class="btn ghost small" v-if="msgs.length" style="color:var(--danger)" @click="clearMsgs">清空全部</button>
        </span>
      </div>
      <div v-if="!msgs.length" class="empty">暂无消息</div>
      <div class="order-item" :class="{unread: !m.is_read}" v-for="m in msgs" :key="m.id" @click="readMsg(m)">
        <div class="row"><b>{{ m.title }}</b><span class="tag gray">{{ m.is_read ? '已读' : '未读' }}</span></div>
        <div class="muted" style="font-size:12px">{{ m.content }}</div>
        <div class="row" style="margin-top:6px">
          <span class="muted" style="font-size:12px">{{ m.created_at ? m.created_at.replace('T',' ').slice(0,16) : '' }}</span>
          <button class="btn small ghost" :disabled="busy" style="color:var(--danger)" @click.stop="delMsg(m)">删除</button>
        </div>
      </div>
    </div>

    <div class="card profile-list" v-if="tab==='points'">
      <div class="row" style="margin-bottom:10px">
        <b>我自定义的交接点</b>
        <span class="muted" style="font-size:12px">仅自己可见 · 最多 5 个</span>
      </div>
      <div v-if="!myPoints.length" class="empty">还没有自定义交接点</div>
      <div class="order-item" v-for="p in myPoints" :key="p.id">
        <div class="row">
          <b>{{ p.name }}</b>
          <button class="btn small ghost" :disabled="busy" style="color:var(--danger)" @click="delPoint(p)">删除</button>
        </div>
        <div class="muted" style="font-size:12px">{{ p.location || '未填写位置' }} · {{ p.open_time }}-{{ p.close_time }}</div>
      </div>
      <div style="border-top:1px solid var(--border);margin-top:10px;padding-top:10px">
        <div class="grid grid-2 keep">
          <div class="field"><label for="profile-point-name">名称（必填）</label><input id="profile-point-name" v-model="np.name" maxlength="40" placeholder="如：3 号宿舍楼门口" /></div>
          <div class="field"><label for="profile-point-location">位置描述</label><input id="profile-point-location" v-model="np.location" maxlength="120" placeholder="如：东区 3 号楼门厅" /></div>
        </div>
        <div class="grid grid-2 keep">
          <div class="field"><label for="profile-point-open">开放时间</label><input id="profile-point-open" type="time" v-model="np.open_time" /></div>
          <div class="field"><label for="profile-point-close">关闭时间</label><input id="profile-point-close" type="time" v-model="np.close_time" /></div>
        </div>
        <button class="btn small" :disabled="busy" @click="addPoint">添加交接点</button>
      </div>
    </div>
    </section></div>
  </div>`,
  setup() {
    const me = ref({});
    const dash = ref({ listings: [], wanteds: [] });
    const favs = ref([]);
    const msgs = ref([]);
    const unread = ref(0);
    const credit = reactive({ score: 0, level: "", logs: [] });
    const wx = reactive({ bound: false, nickname: "" });
    const wxCode = ref("");
    const tabTitles = {listings:"我发布的好书",trades:"我的交易",wanteds:"我的求购",favs:"我的收藏",credit:"信用记录",msgs:"消息通知",points:"我的交接点",settings:"账号设置"};
    const menuItems = [
      {id:"listings",label:"我的发布",icon:"book"},{id:"trades",label:"我的交易",icon:"order"},
      {id:"wanteds",label:"我的求购",icon:"search"},{id:"favs",label:"我的收藏",icon:"heart"},
      {id:"credit",label:"信用记录",icon:"star"},{id:"msgs",label:"消息通知",icon:"message"},
      {id:"points",label:"我的交接点",icon:"pin"},{id:"settings",label:"账号设置",icon:"user"},
    ];
    const tab = ref(Object.hasOwn(tabTitles, store.route.params.tab) ? store.route.params.tab : "listings");
    const loading = ref(true);
    const sectionCount = computed(() => ({listings:dash.value.listings.length,wanteds:dash.value.wanteds.length,favs:favs.value.length,msgs:msgs.value.length,points:myPoints.value.length}[tab.value] ?? null));
    function menuCount(id) {
      return ({listings:dash.value.listings.length,wanteds:dash.value.wanteds.length,favs:favs.value.length,msgs:unread.value}[id] || 0);
    }
    const myPoints = ref([]);
    const np = reactive({ name: "", location: "", open_time: "08:00", close_time: "20:00" });
    const { busy, run } = useBusy();

    async function loadPoints() {
      try { myPoints.value = await api("/handoff/points/mine"); } catch (e) { setError(e.message); }
    }
    function addPoint() {
      if (!np.name.trim()) return setError("请填写交接点名称");
      return run(async () => {
        await api("/handoff/points/mine", { method: "POST", body: { ...np, name: np.name.trim() } });
        np.name = ""; np.location = "";
        setNotice("交接点已添加");
        await loadPoints();
      }).catch((e) => setError(e.message));
    }
    function delPoint(p) {
      return run(async () => {
        await api("/handoff/points/mine/" + p.id, { method: "DELETE" });
        setNotice("已删除");
        await loadPoints();
      }).catch((e) => setError(e.message));
    }

    function selectTab(id) {
      if (!Object.hasOwn(tabTitles, id)) return;
      tab.value = id;
      store.route.params.tab = id;
      history.replaceState(null, "", "#/me?tab=" + id);
    }
    async function load() {
      loading.value = true;
      try {
        me.value = await api("/auth/me");
        dash.value = await api("/auth/dashboard");
        favs.value = await api("/search/favorites/mine");
        const m = await api("/auth/messages");
        msgs.value = m.items; unread.value = m.unread;
        const c = await api("/auth/credit");
        Object.assign(credit, c);
        const w = await api("/auth/wechat/status");
        wx.bound = w.bound; wx.nickname = w.nickname;
      } catch (e) { setError(e.message); }
      finally { loading.value = false; }
    }
    async function bindWechat() {
      try {
        await api("/auth/wechat/bind?code=" + encodeURIComponent(wxCode.value || "demo"), { method: "POST" });
        setNotice("微信绑定成功"); wxCode.value = ""; load();
      } catch (e) { setError(e.message); }
    }
    async function unbindWechat() {
      try {
        await api("/auth/wechat/unbind", { method: "POST" });
        setNotice("已解绑微信"); load();
      } catch (e) { setError(e.message); }
    }
    function act(l, action) {
      return run(async () => {
        await api("/listings/" + l.id + "/" + (action === "refresh" ? "refresh" : (action === "on_shelf" ? "on-shelf" : "off-shelf")), { method: "POST" });
        setNotice("操作成功"); load();
      }).catch((e) => setError(e.message));
    }
    async function readMsg(m) {
      if (m.is_read) return;
      try {
        await api("/auth/messages/" + m.id + "/read", { method: "POST" });
        m.is_read = true; unread.value = Math.max(0, unread.value - 1);
      } catch (e) {}
    }
    async function readAll() {
      await Promise.all(msgs.value.filter((m) => !m.is_read).map(readMsg));
      setNotice("已全部标记为已读");
    }
    function delListing(l) {
      if (!confirm("确定删除该发布？此操作不可恢复。")) return;
      return run(async () => {
        await api("/listings/" + l.id, { method: "DELETE" });
        setNotice("已删除"); load();
      }).catch((e) => setError(e.message));
    }
    function delWanted(w) {
      if (!confirm("确定删除该求购？")) return;
      return run(async () => {
        await api("/listings/wanted/" + w.id, { method: "DELETE" });
        setNotice("已删除"); load();
      }).catch((e) => setError(e.message));
    }
    function unfav(f) {
      return run(async () => {
        await api("/search/favorites/" + f.book_id, { method: "DELETE" });
        setNotice("已取消收藏"); load();
      }).catch((e) => setError(e.message));
    }
    function delMsg(m) {
      return run(async () => {
        await api("/auth/messages/" + m.id, { method: "DELETE" });
        setNotice("已删除"); load();
      }).catch((e) => setError(e.message));
    }
    function clearMsgs() {
      if (!confirm("确定清空全部消息？")) return;
      return run(async () => {
        await api("/auth/messages", { method: "DELETE" });
        setNotice("已清空"); load();
      }).catch((e) => setError(e.message));
    }
    function logout() {
      store.token = ""; store.user = null; localStorage.removeItem("cbc_token"); go("login");
    }
    const isStaff = computed(() => store.user?.role === "admin");
    onMounted(() => { load(); if (tab.value==='points') loadPoints(); });
    watch(tab, (value) => { if (value === 'points') loadPoints(); });
    watch(() => store.route.params.tab, (value) => { tab.value = Object.hasOwn(tabTitles, value) ? value : "listings"; });
    return { store, tabTitles, menuItems, menuCount, sectionCount, me, dash, favs, msgs, unread, credit, wx, wxCode, tab, loading, busy, myPoints, np, load,
             loadPoints, addPoint, delPoint, selectTab,
             act, readMsg, readAll, delListing, delWanted, unfav, delMsg, clearMsgs,
             bindWechat, unbindWechat, logout, go, isStaff, LISTING_STATUS };
  },
};
