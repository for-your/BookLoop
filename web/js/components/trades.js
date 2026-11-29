/* ---------------- 个人中心：我的交易 ---------------- */
const MyTradesPanel = {
  emits: ["changed"],
  template: `
  <div class="profile-trades">
    <div class="profile-trades-toolbar"><div class="nav-tabs" aria-label="交易状态">
      <button :class="{active: tab==='all'}" :aria-pressed="tab==='all'" @click="tab='all'">全部</button>
      <button :class="{active: tab==='pending'}" :aria-pressed="tab==='pending'" @click="tab='pending'">待确认</button>
      <button :class="{active: tab==='confirmed'}" :aria-pressed="tab==='confirmed'" @click="tab='confirmed'">待交接</button>
      <button :class="{active: tab==='completed'}" :aria-pressed="tab==='completed'" @click="tab='completed'">已完成</button>
    </div></div>

    <div class="card profile-list">
      <div v-if="loading" class="spinner">正在加载…</div>
      <div v-else-if="loadError" class="empty"><p>{{ loadError }}</p><button class="btn ghost" @click="load">重新加载</button></div>
      <div v-else-if="!filteredItems.length" class="empty profile-empty"><ui-icon name="order" :size="36"/><h3>{{ tab==='all' ? '还没有交易记录' : '暂无这类交易' }}</h3><a class="btn ghost" href="#/market">逛逛集市<ui-icon name="arrow" :size="16"/></a></div>
      <div v-for="o in (loading || loadError ? [] : filteredItems)" class="order-item" :key="o.id">
        <div class="profile-trade-book"><book-cover :title="o.book_title" :src="o.cover || ''"/><div class="profile-trade-details">
        <div class="row">
          <div>
            <b>{{ o.book_title }}</b> <span class="tag">{{ STATUS_TEXT[o.status] }}</span>
            <span class="tag gray">{{ o.role==='buyer' ? '我买的' : '我卖的' }}</span>
          </div>
          <div class="price">¥{{ fmtPrice(o.price) }}</div>
        </div>
        <div class="profile-trade-meta"><p>订单 {{ o.order_no }} · {{ o.role==='buyer' ? o.seller_name : o.buyer_name }}</p><p>{{ o.point_name || '交接点待定' }} · {{ o.appoint_at ? o.appoint_at.replace('T',' ').slice(0,16) : '交接时间待定' }}</p></div>
        </div></div>
        <div v-if="o.verify_code" class="code-box" style="margin-top:8px">{{ o.verify_code }}</div>
        <div class="profile-row-actions" style="margin-top:12px">
          <button class="btn small" :disabled="busy" v-if="o.status==='pending' && o.role==='seller'" @click="confirm(o)">确认预约</button>
          <button class="btn small ghost" :disabled="busy" v-if="['confirmed','pending_handoff'].includes(o.status)" @click="showVerify(o)">核销</button>
          <button class="btn small ghost" :disabled="busy" v-if="['pending','confirmed','pending_handoff'].includes(o.status)" @click="cancel(o)">取消（违约扣分）</button>
          <button class="btn small ghost" :disabled="busy" v-if="o.status==='completed'" @click="showReview(o)">评价</button>
          <button class="btn small ghost" :disabled="busy" v-if="o.status==='completed'" @click="showAppeal(o)">申诉</button>
        </div>
      </div>
    </div>

    <div class="modal-mask" v-if="verify.order" @click.self="verify.order=null">
      <div class="modal">
        <h3>交接核销</h3>
        <div class="field"><label>核销码（6 位）</label><input v-model="verify.code" /></div>
        <button class="btn" style="width:100%" :disabled="busy" @click="doVerify">确认核销</button>
      </div>
    </div>

    <div class="modal-mask" v-if="review.order" @click.self="review.order=null">
      <div class="modal">
        <h3>评价对方</h3>
        <div class="field"><label>描述相符</label>
          <div class="stars"><span v-for="n in 5" :key="n" class="star" :class="{on: n<=review.desc}" @click="review.desc=n">★</span></div>
        </div>
        <div class="field"><label>成色真实</label>
          <div class="stars"><span v-for="n in 5" :key="n" class="star" :class="{on: n<=review.cond}" @click="review.cond=n">★</span></div>
        </div>
        <div class="field"><label>履约及时</label>
          <div class="stars"><span v-for="n in 5" :key="n" class="star" :class="{on: n<=review.punct}" @click="review.punct=n">★</span></div>
        </div>
        <div class="field"><label>文字评价</label><textarea v-model="review.comment"></textarea></div>
        <button class="btn" style="width:100%" :disabled="busy" @click="doReview">提交评价</button>
      </div>
    </div>

    <div class="modal-mask" v-if="appeal.order" @click.self="appeal.order=null">
      <div class="modal">
        <h3>交易申诉</h3>
        <div class="field"><label>申诉类型</label>
          <select v-model="appeal.type">
            <option>货不对板</option><option>缺页</option><option>未到场</option><option>其他</option>
          </select>
        </div>
        <div class="field"><label>说明</label><textarea v-model="appeal.detail"></textarea></div>
        <button class="btn" style="width:100%" :disabled="busy" @click="doAppeal">提交申诉</button>
      </div>
    </div>

    <div class="modal-mask" v-if="cancelTarget" @click.self="cancelTarget=null">
      <div class="modal">
        <h3>确认取消订单</h3>
        <p class="muted" style="font-size:13px">取消将扣除信用分（临近交接 2 小时内扣 10 分，否则扣 5 分），确定继续？</p>
        <div class="row" style="gap:8px;margin-top:12px">
          <button class="btn ghost" style="flex:1" @click="cancelTarget=null">再想想</button>
          <button class="btn danger" style="flex:1" :disabled="busy" @click="doCancel">确定取消</button>
        </div>
      </div>
    </div>
  </div>`,
  setup(_props, { emit }) {
    const tab = ref("all");
    const items = ref([]);
    const loading = ref(false);
    const loadError = ref("");
    const filteredItems = computed(() => items.value.filter(order => tab.value === "all" || (tab.value === "confirmed" ? ["confirmed", "pending_handoff"].includes(order.status) : order.status === tab.value)));
    const verify = reactive({ order: null, code: "" });
    const review = reactive({ order: null, desc: 5, cond: 5, punct: 5, comment: "" });
    const appeal = reactive({ order: null, type: "货不对板", detail: "" });
    const cancelTarget = ref(null);
    const { busy, run } = useBusy();

    async function load() {
      loading.value = true;
      loadError.value = "";
      try { items.value = await api("/orders"); }
      catch (e) { loadError.value = e.message; }
      finally { loading.value = false; }
    }
    async function refresh() {
      await load();
      emit("changed");
    }
    function confirm(o) {
      return run(async () => {
        await api("/orders/" + o.id + "/confirm", { method: "POST", body: {} });
        setNotice("已确认"); await refresh();
      }).catch((e) => setError(e.message));
    }
    function cancel(o) { cancelTarget.value = o; }
    function doCancel() {
      const o = cancelTarget.value;
      if (!o) return;
      return run(async () => {
        await api("/orders/" + o.id + "/cancel", { method: "POST", body: { reason: "用户取消" } });
        setNotice("订单已取消"); cancelTarget.value = null; await refresh();
      }).catch((e) => setError(e.message));
    }
    function showVerify(o) { verify.order = o; verify.code = ""; }
    function doVerify() {
      return run(async () => {
        await api("/orders/" + verify.order.id + "/verify", { method: "POST", body: { code: verify.code } });
        setNotice("核销成功，交易完成"); verify.order = null; await refresh();
      }).catch((e) => setError(e.message));
    }
    function showReview(o) { review.order = o; review.comment = ""; review.desc = review.cond = review.punct = 5; }
    function doReview() {
      return run(async () => {
        await api("/reviews", { method: "POST", body: { order_id: review.order.id, rating_desc: review.desc, rating_condition: review.cond, rating_punctual: review.punct, comment: review.comment } });
        setNotice("评价已提交"); review.order = null; await refresh();
      }).catch((e) => setError(e.message));
    }
    function showAppeal(o) { appeal.order = o; appeal.detail = ""; }
    function doAppeal() {
      return run(async () => {
        await api("/orders/" + appeal.order.id + "/appeal", { method: "POST", body: { reason_type: appeal.type, detail: appeal.detail } });
        setNotice("申诉已提交"); appeal.order = null; await refresh();
      }).catch((e) => setError(e.message));
    }
    onMounted(load);
    return { tab, filteredItems, loading, loadError, verify, review, appeal, cancelTarget, busy, load, confirm, cancel, doCancel, showVerify, doVerify, showReview, doReview, showAppeal, doAppeal, STATUS_TEXT };
  },
};
