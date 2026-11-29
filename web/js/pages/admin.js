/* ---------------- 组件：后台管理 ---------------- */
const LOG_ACTION_TEXT = {
  login: "登录", register: "注册", listing_create: "发布挂牌", listing_update: "编辑挂牌",
  listing_off: "下架", listing_delete: "删除挂牌", listing_ban: "违规下架",
  order_create: "预约下单", order_confirm: "确认预约", order_cancel: "取消订单",
  order_verify: "交接核销", report_handle: "举报处理", user_status: "账号状态",
  credit_adjust: "信用调整", donation_approve: "捐赠审核", param_update: "参数修改",
  appeal_judge: "申诉裁定", book_import: "教材导入", book_audit: "教材审核",
  point_create: "新增交接点", point_update: "交接点维护", point_delete: "删除交接点",
  point_create_self: "自定义交接点", point_delete_self: "删除自定义交接点",
};
const USER_STATUS_TEXT = { active: "正常", disabled: "已禁用" };
const ROLE_TEXT = { student: "学生", admin: "平台管理员" };
const DONATION_STATUS_TEXT = { pending: "待审核", approved: "已通过", recycled: "已回收", donated: "已赠予" };
const TARGET_TEXT = { listing: "挂牌", user: "用户" };
const PARAM_NAME_TEXT = {
  price_ratio_max: "挂牌价上限比例", price_ratio_min_suggest: "建议售价下限比例",
  max_on_sale_per_user: "单用户在架上限", max_same_isbn_per_user: "同一书籍在架上限",
  listing_valid_days: "挂牌有效期（天）", reserve_lock_hours: "预约锁定时长（小时）",
  confirm_timeout_hours: "卖家确认超时（小时）", max_reschedule: "最多改约次数",
  cancel_penalty: "取消订单扣分", cancel_penalty_urgent: "临近交接取消扣分",
  cancel_urgent_hours: "临近交接时限（小时）", order_overtime_hours: "超时未核销关闭（小时）",
  overtime_penalty: "超时扣分", slot_capacity: "单时段容量", storage_days: "交接点暂存天数",
  credit_init: "初始信用分", credit_max: "信用分上限", credit_deal_add: "成交加分",
  credit_good_add: "好评加分", credit_bad_sub: "差评扣分",
  credit_appeal_lose_sub: "申诉败诉扣分", credit_publish_min: "发布信用分下限",
  idle_months_offline: "闲置自动下架（月）",
};

const AdminView = {
  template: `
  <div class="container admin-page">
    <header class="admin-heading"><div><h1>管理后台</h1><p>教材流转、校园信用与平台运行</p></div><div class="admin-heading-actions"><a class="btn ghost" href="#/me"><ui-icon name="user" :size="16"/>我的书架</a><button class="btn admin-refresh" :disabled="loading || busy" @click="loadAll"><ui-icon name="clock" :size="16"/>{{ loading ? '更新中…' : '刷新数据' }}</button></div></header>

    <div v-if="loadError" class="admin-alert" role="alert"><ui-icon name="message" :size="18"/><span>{{ loadError }}</span><button :disabled="loading" @click="loadAll">重新加载</button></div>
    <div v-if="loading && !loaded" class="admin-initial-loading" role="status"><span class="admin-loading-mark"></span>正在加载管理数据…</div>
    <template v-if="loaded">
      <section class="admin-metrics" aria-label="平台概况">
        <article class="admin-metric"><div><span>教材复用率</span><ui-icon name="leaf" :size="18"/></div><strong>{{ stats.reuse_rate ?? 0 }}<small>%</small></strong><p>已成交 / 成交与在架教材</p></article>
        <article class="admin-metric"><div><span>累计节约</span><ui-icon name="book" :size="18"/></div><strong><small>¥</small>{{ fmtPrice(stats.saved_amount || 0) }}</strong><p>按成交教材原价计算</p></article>
        <article class="admin-metric"><div><span>完成交易</span><ui-icon name="order" :size="18"/></div><strong>{{ stats.deals ?? 0 }}<small>笔</small></strong><p>当前在架 {{ stats.on_sale ?? 0 }} 本</p></article>
        <article class="admin-metric"><div><span>平台用户</span><ui-icon name="user" :size="18"/></div><strong>{{ stats.users ?? 0 }}<small>人</small></strong><p>学生与平台管理员</p></article>
      </section>

      <div class="admin-workspace" :aria-busy="loading">
        <aside class="admin-sidebar"><nav aria-label="后台管理栏目"><button v-for="item in menuItems" :key="item.id" :class="{active:tab===item.id}" :aria-current="tab===item.id ? 'page' : null" @click="selectTab(item.id)"><ui-icon :name="item.icon" :size="18"/><span>{{ item.label }}</span><span v-if="item.id==='audit' && pendingCount" class="admin-nav-count">{{ pendingCount }}</span><ui-icon v-else name="chevron" :size="13" class="admin-menu-chevron"/></button></nav><div class="admin-sidebar-footer"><ui-icon name="shield" :size="16"/><span>平台管理员</span></div></aside>
        <section class="admin-content" aria-labelledby="admin-section-title">
          <div class="admin-section-heading"><div><h2 id="admin-section-title">{{ currentMenu.label }}</h2><p>{{ currentMenu.description }}</p></div><span class="admin-sync" role="status">{{ loading ? '正在更新…' : updatedAt ? '更新于 ' + updatedAt : '' }}</span></div>

          <div v-if="tab==='audit'" class="admin-audit-grid">
            <section class="admin-panel"><header class="admin-panel-heading"><h3><ui-icon name="book" :size="18"/>教材审核</h3><span class="admin-count">{{ pending.books.length }}</span></header><div v-if="!pending.books.length" class="admin-empty"><span><ui-icon name="check" :size="24"/></span><h4>暂无待审核教材</h4><p>新提交的目录教材会显示在这里。</p></div><article v-for="b in pending.books" :key="b.id" class="admin-review-item"><div class="admin-review-book"><book-cover :title="b.title" :src="b.cover || ''"/><div><h4>{{ b.title }}</h4><p>{{ b.author || '作者待补充' }}</p><small>编号 {{ b.isbn }}</small></div></div><div class="admin-row-actions"><button class="btn ghost" :disabled="busy || loading" @click="audit(b.id,false)">驳回</button><button class="btn" :disabled="busy || loading" @click="audit(b.id,true)"><ui-icon name="check" :size="14"/>审核通过</button></div></article></section>
            <section class="admin-panel"><header class="admin-panel-heading"><h3><ui-icon name="shield" :size="18"/>举报处理</h3><span class="admin-count">{{ pending.reports.length }}</span></header><div v-if="!pending.reports.length" class="admin-empty"><span><ui-icon name="shield" :size="24"/></span><h4>暂无待处理举报</h4><p>交易与内容举报将在这里集中处理。</p></div><article v-for="r in pending.reports" :key="r.id" class="admin-review-item"><span class="admin-badge warn">{{ r.reason_type }}</span><h4>{{ TARGET_TEXT[r.target_type] || r.target_type }} #{{ r.target_id }}</h4><p>{{ r.detail || '未填写补充说明' }}</p><div class="admin-row-actions"><button class="btn ghost" :disabled="busy || loading" @click="handleReport(r.id,false)">标记处理</button><button class="btn admin-danger" :disabled="busy || loading" @click="handleReport(r.id,true)">下架处理</button></div></article></section>
          </div>

          <section v-if="tab==='users'" class="admin-panel">
            <div class="admin-toolbar"><div class="search-control admin-search"><ui-icon name="search" :size="18"/><input type="search" aria-label="搜索用户" v-model="kw" placeholder="搜索姓名、学号或学院"/></div><ui-select centered label="用户角色" v-model="userRole" :options="[{value:'',label:'全部角色'},{value:'student',label:'学生'},{value:'admin',label:'平台管理员'}]"/><ui-select centered label="账号状态" v-model="userStatus" :options="[{value:'',label:'全部状态'},{value:'active',label:'正常'},{value:'disabled',label:'已禁用'}]"/></div>
            <div class="admin-table-scroll" tabindex="0" role="region" aria-label="用户列表，可横向滚动"><table class="admin-table admin-user-table"><thead><tr><th scope="col">用户</th><th scope="col">学院 / 角色</th><th scope="col">信用积分</th><th scope="col">状态</th><th scope="col" class="admin-align-end">管理操作</th></tr></thead><tbody><tr v-for="u in pagedUsers" :key="u.id"><td><div class="admin-user-cell"><span class="admin-avatar">{{ (u.name || '用').slice(0,1) }}</span><div><strong>{{ u.name }}</strong><small>{{ u.student_no }}</small></div></div></td><td><strong class="admin-college">{{ u.college || '未填写学院' }}</strong><small>{{ ROLE_TEXT[u.role] || u.role }}</small></td><td><span class="admin-credit" :class="{low:u.credit_score<60}">{{ u.credit_score }}</span><small>{{ u.level }}</small></td><td><span class="admin-badge" :class="{warn:u.status!=='active'}">{{ USER_STATUS_TEXT[u.status] || u.status }}</span></td><td><div class="admin-row-actions"><button class="btn ghost" :class="{'admin-danger-text':u.status==='active'}" :disabled="busy || loading" @click="toggle(u)">{{ u.status==='active' ? '禁用' : '启用' }}</button><button class="btn ghost" :disabled="busy || loading" @click="adjust(u)">调整信用</button></div></td></tr></tbody></table></div>
            <div v-if="!filteredUsers.length" class="admin-empty"><span><ui-icon name="search" :size="24"/></span><h4>没有匹配的用户</h4><button class="btn ghost" @click="kw='';userRole='';userStatus=''">清除筛选</button></div>
            <footer class="admin-pagination"><span>筛选结果 {{ filteredUsers.length }} 人<span v-if="usersTotal>allUsers.length"> · 已载入 {{ allUsers.length }} / {{ usersTotal }} 人</span></span><div><button aria-label="用户列表上一页" :disabled="userPage<=1" @click="userPage--"><ui-icon name="chevron" :size="14" class="admin-prev"/></button><span>{{ userPage }} / {{ userPages }}</span><button aria-label="用户列表下一页" :disabled="userPage>=userPages" @click="userPage++"><ui-icon name="chevron" :size="14"/></button></div></footer>
          </section>

          <section v-if="tab==='params'" class="admin-panel">
            <div class="admin-toolbar"><div class="search-control admin-search"><ui-icon name="search" :size="18"/><input type="search" aria-label="搜索参数" v-model="paramsKw" placeholder="搜索参数名称或配置项"/></div><span class="admin-toolbar-count">{{ filteredParams.length }} 项<span v-if="dirtyCount"> · {{ dirtyCount }} 项未保存</span></span></div>
            <div v-if="!filteredParams.length" class="admin-empty"><span><ui-icon name="filter" :size="24"/></span><h4>没有匹配的参数</h4><button class="btn ghost" @click="paramsKw=''">清除搜索</button></div>
            <article v-for="p in filteredParams" :key="p.key" class="admin-param-row"><div><h3>{{ PARAM_NAME_TEXT[p.key] || p.key }}<span v-if="isParamDirty(p)" class="admin-unsaved">未保存</span></h3><p>{{ p.remark || '平台运行参数' }}</p><small><code>{{ p.key }}</code> · 默认 {{ p.default }}</small></div><div class="admin-param-controls"><input :aria-label="PARAM_NAME_TEXT[p.key] || p.key" v-model="p.value" :disabled="busy || loading"/><button class="btn" :disabled="busy || loading || !isParamDirty(p)" @click="saveParam(p)">保存</button><button class="btn ghost" :disabled="busy || loading || String(p.value)===String(p.default)" @click="resetParam(p)">恢复默认</button></div></article>
          </section>

          <section v-if="tab==='donations'" class="admin-panel">
            <div class="admin-toolbar"><ui-select centered label="捐赠状态" v-model="donationStatus" :options="[{value:'',label:'全部状态'},{value:'pending',label:'待审核'},{value:'approved',label:'已通过'},{value:'recycled',label:'已回收'},{value:'donated',label:'已赠予'}]"/><span class="admin-toolbar-count">{{ filteredDonations.length }} 条记录</span></div>
            <div v-if="!filteredDonations.length" class="admin-empty"><span><ui-icon name="leaf" :size="24"/></span><h4>{{ donationStatus ? '暂无这类捐赠' : '暂无捐赠记录' }}</h4><p>同学提交的教材捐赠会在这里汇总。</p></div>
            <article v-for="d in filteredDonations" :key="d.id" class="admin-donation-row"><span class="admin-donation-icon"><ui-icon name="leaf" :size="23"/></span><div class="admin-donation-detail"><h3>{{ d.book_title }}<span>× {{ d.quantity }}</span></h3><p>{{ d.user }} · {{ formatTime(d.created_at) }}</p><small>受赠人 / 去向：{{ d.beneficiary || '待分配' }}</small></div><span class="admin-badge" :class="{warn:d.status==='pending'}">{{ DONATION_STATUS_TEXT[d.status] || d.status }}</span><button class="btn" :disabled="busy || loading" v-if="d.status==='pending'" @click="approve(d)">审核分配<ui-icon name="arrow" :size="14"/></button></article>
          </section>

          <section v-if="tab==='logs'" class="admin-panel">
            <div class="admin-toolbar"><ui-select centered label="操作日志动作" v-model="logAction" :options="[{value:'',label:'全部动作'},...Object.entries(LOG_ACTION_TEXT).map(([value,label])=>({value,label}))]" searchable/><span class="admin-toolbar-count">{{ filteredLogs.length }} 条记录<span v-if="logsTotal>logs.length"> · 最近 {{ logs.length }} / {{ logsTotal }} 条</span></span></div>
            <div class="admin-table-scroll" tabindex="0" role="region" aria-label="操作日志，可横向滚动"><table class="admin-table admin-log-table"><thead><tr><th scope="col">操作时间</th><th scope="col">操作人</th><th scope="col">动作 / 对象</th><th scope="col">变更详情</th><th scope="col">IP</th></tr></thead><tbody><tr v-for="l in pagedLogs" :key="l.id"><td class="admin-nowrap">{{ formatTime(l.created_at) }}</td><td>{{ operatorName(l.operator_id) }}</td><td><span class="admin-badge neutral">{{ LOG_ACTION_TEXT[l.action] || l.action }}</span><small>{{ l.target || '—' }}</small></td><td><details v-if="l.before || l.after" class="admin-log-detail"><summary>查看变更</summary><div><span v-if="l.before">变更前：{{ l.before }}</span><span v-if="l.after">变更后：{{ l.after }}</span></div></details><span v-else class="muted">—</span></td><td class="admin-nowrap"><code>{{ l.ip || '—' }}</code></td></tr></tbody></table></div>
            <div v-if="!filteredLogs.length" class="admin-empty"><span><ui-icon name="order" :size="24"/></span><h4>暂无匹配的操作记录</h4></div>
            <footer class="admin-pagination"><span>每页 10 条</span><div><button aria-label="操作日志上一页" :disabled="logPage<=1" @click="logPage--"><ui-icon name="chevron" :size="14" class="admin-prev"/></button><span>{{ logPage }} / {{ logPages }}</span><button aria-label="操作日志下一页" :disabled="logPage>=logPages" @click="logPage++"><ui-icon name="chevron" :size="14"/></button></div></footer>
          </section>

          <div v-if="tab==='rank'" class="admin-rank-grid">
            <section class="admin-panel"><header class="admin-panel-heading"><h3><ui-icon name="cap" :size="18"/>学院成交排行</h3><span>成交笔数</span></header><div v-if="!stats.college_rank?.length" class="admin-empty"><span><ui-icon name="cap" :size="24"/></span><h4>暂无学院成交数据</h4></div><div class="admin-rank-item" v-for="(r,i) in stats.college_rank" :key="r.college"><div><span><em>{{ String(i+1).padStart(2,'0') }}</em>{{ r.college }}</span><b>{{ r.count }} 笔</b></div><div class="admin-bar"><span :style="{width:pct(r.count,maxCollege)}"></span></div></div></section>
            <section class="admin-panel"><header class="admin-panel-heading"><h3><ui-icon name="book" :size="18"/>热门教材</h3><span>成交笔数</span></header><div v-if="!stats.hot_books?.length" class="admin-empty"><span><ui-icon name="book" :size="24"/></span><h4>暂无教材成交数据</h4></div><div class="admin-rank-item" v-for="(b,i) in stats.hot_books" :key="b.book_id"><div><span><em>{{ String(i+1).padStart(2,'0') }}</em>{{ b.title }}</span><b>{{ b.deal_count }} 笔</b></div><div class="admin-bar"><span :style="{width:pct(b.deal_count,maxHot)}"></span></div></div></section>
            <section class="admin-panel admin-point-load"><header class="admin-panel-heading"><h3><ui-icon name="pin" :size="18"/>交接点负载</h3><span>成交量 / 容量</span></header><div v-if="!stats.point_load?.length" class="admin-empty"><h4>暂无交接点数据</h4></div><div class="admin-rank-item" v-for="p in stats.point_load" :key="p.point_id"><div><span>{{ p.name }}</span><b>{{ p.deal_count }} 笔 · {{ p.load_rate }}%</b></div><div class="admin-bar"><span :style="{width:Math.min(100,Math.max(0,p.load_rate))+'%'}"></span></div></div></section>
            <section class="admin-export"><div><ui-icon name="order" :size="22"/><h3>导出平台报表</h3><p>按月、季度或学期下载 Excel 统计表。</p></div><div><button class="btn ghost" :disabled="!!exporting" v-for="period in reportPeriods" :key="period.value" @click="exportReport(period.value)">{{ exporting===period.value ? '导出中…' : period.label }}<ui-icon name="arrow" :size="14"/></button></div></section>
          </div>
        </section>
      </div>
    </template>

    <div class="modal-mask" v-if="adjustTarget" @click.self="!busy && (adjustTarget=null)"><form class="modal admin-modal" @submit.prevent="doAdjust" novalidate><header><h3>调整信用分</h3><button type="button" class="admin-close" :disabled="busy" aria-label="关闭信用调整" @click="adjustTarget=null"><ui-icon name="close" :size="18"/></button></header><div class="admin-modal-context"><span class="admin-avatar">{{ adjustTarget.name.slice(0,1) }}</span><div><strong>{{ adjustTarget.name }}</strong><small>{{ adjustTarget.student_no }} · 当前 {{ adjustTarget.credit_score }} 分</small></div></div><div class="field"><label for="admin-credit-delta">变动分值<span>正数增加，负数扣减</span></label><input id="admin-credit-delta" type="number" step="1" v-model.number="adjustForm.delta" :disabled="busy" data-dialog-focus/></div><div class="field"><label for="admin-credit-reason">调整原因</label><input id="admin-credit-reason" v-model="adjustForm.reason" :disabled="busy" maxlength="200" placeholder="说明本次调整的依据"/></div><p v-if="actionError" class="admin-form-error" role="alert">{{ actionError }}</p><footer><button class="btn ghost" type="button" :disabled="busy" @click="adjustTarget=null">取消</button><button class="btn" type="submit" :disabled="busy">{{ busy ? '保存中…' : '确认调整' }}</button></footer></form></div>
    <div class="modal-mask" v-if="donateTarget" @click.self="!busy && (donateTarget=null)"><form class="modal admin-modal" @submit.prevent="doApprove" novalidate><header><h3>审核捐赠</h3><button class="admin-close" type="button" :disabled="busy" aria-label="关闭捐赠审核" @click="donateTarget=null"><ui-icon name="close" :size="18"/></button></header><p class="admin-modal-summary">{{ donateTarget.user }} 捐赠《{{ donateTarget.book_title }}》× {{ donateTarget.quantity }}</p><div class="field"><label for="admin-donation-beneficiary">受赠人 / 分配去向<span>选填</span></label><input id="admin-donation-beneficiary" v-model="donateForm.beneficiary" :disabled="busy" placeholder="如：学工部审核名单 / 张同学" maxlength="120" data-dialog-focus/></div><p v-if="actionError" class="admin-form-error" role="alert">{{ actionError }}</p><footer><button class="btn ghost" type="button" :disabled="busy" @click="donateTarget=null">取消</button><button class="btn" type="submit" :disabled="busy">{{ busy ? '保存中…' : '通过审核' }}</button></footer></form></div>
  </div>
`,
  setup() {
    const menuItems = [
      {id:"audit",label:"内容审核",icon:"shield",description:"处理教材目录与内容举报"},
      {id:"users",label:"用户管理",icon:"user",description:"查看校园账号、信用与使用状态"},
      {id:"params",label:"参数配置",icon:"filter",description:"管理交易规则与信用阈值，保存后生效"},
      {id:"donations",label:"捐赠回收",icon:"leaf",description:"审核教材捐赠，记录知识传递的去向"},
      {id:"logs",label:"操作日志",icon:"order",description:"查询最近的平台操作与变更记录"},
      {id:"rank",label:"统计排行",icon:"grid",description:"了解教材流转情况，导出平台报表"},
    ];
    const initialTab = store.route.params.tab;
    const tab = ref(menuItems.some(item=>item.id===initialTab) ? initialTab : "audit");
    const currentMenu = computed(()=>menuItems.find(item=>item.id===tab.value));
    const pendingCount = computed(()=>pending.value.books.length + pending.value.reports.length);
    const reportPeriods = [{value:"month",label:"月报"},{value:"quarter",label:"季报"},{value:"term",label:"学期报"}];
    const stats = ref({});
    const pending = ref({ books: [], reports: [] });
    const allUsers = ref([]);
    const params = ref([]);
    const donations = ref([]);
    const logs = ref([]);
    const kw = ref("");
    const paramsKw = ref("");
    const donationStatus = ref("");
    const logAction = ref("");
    const loading = ref(true);
    const loaded = ref(false);
    const loadError = ref("");
    const actionError = ref("");
    const updatedAt = ref("");
    const exporting = ref("");
    const userRole = ref("");
    const userStatus = ref("");
    const userPage = ref(1);
    const logPage = ref(1);
    const usersTotal = ref(0);
    const logsTotal = ref(0);
    const adjustTarget = ref(null);
    const adjustForm = reactive({ delta: 0, reason: "管理员人工调整" });
    const donateTarget = ref(null);
    const donateForm = reactive({ beneficiary: "" });
    const { busy, run } = useBusy();

    const filteredUsers = computed(() => {
      const q = kw.value.trim().toLowerCase();
      return allUsers.value.filter((u) =>
        (!userRole.value || u.role===userRole.value) && (!userStatus.value || u.status===userStatus.value) && (
        !q || (u.name || "").toLowerCase().includes(q) ||
        (u.college || "").toLowerCase().includes(q) ||
        String(u.student_no || "").includes(q))
      );
    });
    const filteredParams = computed(() => {
      const q = paramsKw.value.trim().toLowerCase();
      if (!q) return params.value;
      return params.value.filter((p) =>
        (p.key || "").toLowerCase().includes(q) || (p.remark || "").toLowerCase().includes(q) || (PARAM_NAME_TEXT[p.key] || "").includes(q)
      );
    });
    const filteredDonations = computed(() =>
      donationStatus.value ? donations.value.filter((d) => d.status === donationStatus.value) : donations.value
    );
    const filteredLogs = computed(() =>
      logAction.value ? logs.value.filter((l) => l.action === logAction.value) : logs.value
    );
    const userPages = computed(()=>Math.max(1,Math.ceil(filteredUsers.value.length/10)));
    const logPages = computed(()=>Math.max(1,Math.ceil(filteredLogs.value.length/10)));
    const pagedUsers = computed(()=>filteredUsers.value.slice((userPage.value-1)*10,userPage.value*10));
    const pagedLogs = computed(()=>filteredLogs.value.slice((logPage.value-1)*10,logPage.value*10));
    watch([kw,userRole,userStatus],()=>userPage.value=1);
    watch(logAction,()=>logPage.value=1);
    watch(userPages,value=>userPage.value=Math.min(userPage.value,value));
    watch(logPages,value=>logPage.value=Math.min(logPage.value,value));
    const isParamDirty = p=>String(p.value)!==String(p.saved);
    const dirtyCount = computed(()=>params.value.filter(isParamDirty).length);
    function selectTab(id) {
      tab.value=id;
      store.route.params.tab=id;
      history.replaceState(null,"","#/admin?tab="+id);
    }
    function formatTime(value) { return value ? value.replace("T"," ").slice(0,16) : "—"; }
    const maxCollege = computed(() => Math.max(1, ...(stats.value.college_rank || []).map((r) => r.count)));
    const maxHot = computed(() => Math.max(1, ...(stats.value.hot_books || []).map((b) => b.deal_count)));
    function pct(v, max) { return Math.round((v / max) * 100) + "%"; }
    function operatorName(id) {
      const u = allUsers.value.find((x) => x.id === id);
      return u ? u.name : id ? "#" + id : "系统";
    }

    async function loadAll() {
      if (loaded.value && dirtyCount.value && !confirm("刷新将放弃尚未保存的参数修改，是否继续？")) return;
      loading.value = true;
      loadError.value = "";
      try {
        const [overview,review,donationRows,logRows,paramRows,userRows] = await Promise.all([
          api("/admin/stats/overview"),api("/admin/pending"),api("/admin/donations"),
          api("/admin/logs?size=200"),api("/admin/params"),api("/admin/users?size=200"),
        ]);
        stats.value=overview; pending.value=review; donations.value=donationRows;
        logs.value=logRows.items; logsTotal.value=logRows.total;
        params.value=paramRows.map(p=>({...p,saved:p.value}));
        allUsers.value=userRows.items; usersTotal.value=userRows.total;
        loaded.value=true;
        updatedAt.value=new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"});
      } catch (e) { loadError.value=e.message; }
      finally { loading.value = false; }
    }
    function audit(id, okv) {
      if (!confirm(okv ? "确认审核通过该教材？" : "确认驳回该教材？")) return;
      return run(async () => {
        await api("/catalog/books/" + id + "/audit?approved=" + okv, { method: "POST" });
        setNotice("已审核"); await loadAll();
      }).catch((e) => setError(e.message));
    }
    function handleReport(id, ban) {
      if (!confirm(ban ? "确认下架该内容并标记处理？" : "确认仅标记为已处理？")) return;
      return run(async () => {
        await api("/admin/reports/" + id + "/handle?result=" + (ban ? "已下架" : "已处理") + "&ban=" + ban, { method: "POST" });
        setNotice("已处理"); await loadAll();
      }).catch((e) => setError(e.message));
    }
    function toggle(u) {
      const act = u.status === "active" ? "禁用" : "启用";
      if (!confirm("确认" + act + "用户 " + u.name + "？")) return;
      return run(async () => {
        await api("/admin/users/" + u.id + "/status?status=" + (u.status === "active" ? "disabled" : "active"), { method: "POST" });
        setNotice("已" + act); await loadAll();
      }).catch((e) => setError(e.message));
    }
    function adjust(u) {
      actionError.value="";
      adjustTarget.value = u;
      adjustForm.delta = 0;
      adjustForm.reason = "管理员人工调整";
    }
    function doAdjust() {
      const u = adjustTarget.value;
      if (!u) return;
      actionError.value="";
      if (!Number.isInteger(adjustForm.delta) || adjustForm.delta===0) { actionError.value="请填写非零整数分值"; return; }
      if (!adjustForm.reason.trim()) { actionError.value="请填写调整原因"; return; }
      return run(async () => {
        await api("/admin/users/" + u.id + "/credit?delta=" + Number(adjustForm.delta) + "&reason=" + encodeURIComponent(adjustForm.reason), { method: "POST" });
        setNotice("已调整"); adjustTarget.value = null; await loadAll();
      }).catch((e) => actionError.value=e.message);
    }
    function saveParam(p) {
      const value=p.value;
      return run(async () => {
        await api("/admin/params", { method: "PUT", body: { key: p.key, value } });
        p.saved=value;
        setNotice("参数已更新");
      }).catch((e) => setError(e.message));
    }
    function resetParam(p) {
      p.value = p.default;
      return saveParam(p);
    }
    function approve(d) {
      actionError.value="";
      donateTarget.value = d;
      donateForm.beneficiary = "";
    }
    function doApprove() {
      const d = donateTarget.value;
      if (!d) return;
      return run(async () => {
        await api("/admin/donations/" + d.id + "/approve?beneficiary=" + encodeURIComponent(donateForm.beneficiary || "待分配"), { method: "POST" });
        setNotice("审核通过"); donateTarget.value = null; await loadAll();
      }).catch((e) => actionError.value=e.message);
    }
    async function exportReport(period) {
      if (exporting.value) return;
      exporting.value=period;
      try {
        const res = await fetch(API + "/admin/stats/export?period=" + period, {
          headers: { Authorization: "Bearer " + store.token },
        });
        if (!res.ok) throw new Error("导出失败，请稍后重试");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "report_" + period + ".xlsx";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setNotice("报表已导出");
      } catch (e) { setError(e.message); }
      finally { exporting.value=""; }
    }
    onMounted(loadAll);
    return {
      tab, stats, pending, allUsers, filteredUsers, kw, params, paramsKw, filteredParams,
      menuItems,currentMenu,pendingCount,reportPeriods,selectTab,formatTime,
      loaded,loadError,actionError,updatedAt,exporting,userRole,userStatus,userPage,logPage,usersTotal,logsTotal,
      userPages,logPages,pagedUsers,pagedLogs,isParamDirty,dirtyCount,
      donations, donationStatus, filteredDonations, logs, logAction, filteredLogs,
      loading, busy, adjustTarget, adjustForm, donateTarget, donateForm,
      maxCollege, maxHot, pct, operatorName, LOG_ACTION_TEXT, USER_STATUS_TEXT,
      ROLE_TEXT, DONATION_STATUS_TEXT, TARGET_TEXT, PARAM_NAME_TEXT,
      audit, handleReport, toggle, adjust, doAdjust,
      saveParam, resetParam, approve, doApprove, exportReport, loadAll,
    };
  },
};
