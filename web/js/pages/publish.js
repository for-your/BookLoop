/* ---------------- 组件：发布 ---------------- */
const PublishView = {
  template: `
  <div class="container publish-page">
    <header class="publish-heading"><h1>发布书籍</h1><a class="publish-back" href="#/me"><ui-icon name="user" :size="16"/>我的书架<ui-icon name="chevron" :size="14"/></a></header>
    <form class="publish-form-layout" @submit.prevent="submit" novalidate>
      <aside class="card publish-upload-column"><div class="publish-section-heading"><h2><span>01</span>实物照片</h2><span class="publish-photo-count">{{ form.images.length }} 张</span></div>
        <label class="upload-zone" :class="{'is-dragging':dragging,'has-photos':form.images.length,'is-uploading':uploading}" @dragover.prevent="onDragOver" @dragleave.prevent="dragging=false" @drop.prevent="onDrop">
          <span class="publish-upload-symbol"><ui-icon name="upload" :size="28"/></span><strong>{{ uploading ? '正在上传 '+uploadProgress.done+' / '+uploadProgress.total : form.images.length ? '继续添加照片' : '点击或拖放照片' }}</strong><span>JPG / PNG / WebP · 每张不超过 5MB</span><span v-if="!form.images.length" class="publish-upload-action">选择照片<ui-icon name="plus" :size="15"/></span>
          <input type="file" aria-label="上传书籍实物照片" accept="image/jpeg,image/png,image/webp" multiple @change="upload" :disabled="busy"/>
        </label>
        <div v-if="uploading" class="publish-upload-progress" role="status"><progress :value="uploadProgress.done" :max="uploadProgress.total" :aria-label="'已处理 '+uploadProgress.done+' 张，共 '+uploadProgress.total+' 张'"/><span>{{ uploadProgress.done }} / {{ uploadProgress.total }}</span></div>
        <div v-if="form.images.length" class="publish-photo-grid"><div class="publish-photo" v-for="(image,index) in form.images" :key="index"><img :src="image" :alt="'实物照片 '+(index+1)"/><span class="publish-photo-index">{{ String(index+1).padStart(2,'0') }}</span><button class="publish-remove-photo" type="button" :disabled="busy" :aria-label="'移除照片 '+(index+1)" @click="removeImg(index)"><ui-icon name="close" :size="16"/></button></div></div>
        <p v-if="uploadError" class="publish-error" role="alert">{{ uploadError }}</p><p v-else class="publish-photo-tip"><ui-icon :name="form.images.length ? 'check' : 'camera'" :size="15"/>{{ form.images.length ? '照片已就绪，可继续添加或移除。' : '至少 1 张实拍图，建议包含封面和内页。' }}</p>
      </aside>
      <section class="card publish-fields"><div class="publish-section-heading"><h2><span>02</span>书籍信息</h2></div>
      <div class="field">
        <label for="publish-book">教材目录</label>
        <div class="search-control"><ui-icon name="search" :size="18"/><input id="publish-book" type="search" v-model="kw" @input="onKwInput" placeholder="输入书名或书籍编号" autocomplete="off" :disabled="busy" aria-controls="publish-book-results" :aria-expanded="!!books.length" @keydown.esc="books=[]"/></div>
        <p v-if="searching" class="hint" role="status">正在查找教材…</p><p v-else-if="searchError" class="publish-error" role="alert">{{ searchError }}</p><p v-else-if="searched && !books.length && !selected" class="hint">未找到相关教材，试试其他书名或编号。</p>
        <div v-if="books.length" id="publish-book-results" class="search-results">
          <button v-for="book in books" :key="book.id" type="button" @click="pick(book)"><book-cover :title="book.title" :src="book.cover || ''"/><span>{{ book.title }}<small>编号 {{ book.isbn }} · {{ book.price > 0 ? '原价 ¥'+fmtPrice(book.price) : '原价待补充' }}</small></span><ui-icon name="plus" :size="16"/></button>
        </div>
        <div v-if="selected" class="publish-selected-book"><book-cover :title="selected.title" :src="selected.cover || ''"/><div><strong>{{ selected.title }}</strong><span>编号 {{ selected.isbn }}</span><span>{{ selected.price > 0 ? '原价 ¥'+fmtPrice(selected.price) : '目录原价待补充' }}</span></div><ui-icon name="check" :size="19"/></div>
      </div>

      <div class="grid grid-2 keep">
        <div class="field"><span>书籍成色</span>
          <ui-select label="书籍成色" v-model="form.condition_level" :options="conditions.map(value=>({value,label:value}))" :disabled="busy"/>
        </div>
        <div class="field"><label for="publish-price">转让价格（元）</label>
          <div class="publish-price-input"><span aria-hidden="true">¥</span><input id="publish-price" type="number" min="0" step="0.01" :max="selected?.price > 0 ? suggest.max : undefined" v-model.number="form.price" :disabled="busy" /></div>
          <div class="hint" v-if="suggest.max">建议区间 ¥{{ fmtPrice(suggest.min) }} ~ ¥{{ fmtPrice(suggest.max) }}</div>
        </div>
      </div>

      <div class="field"><span>交接地点</span>
        <div class="publish-point-row">
          <ui-select label="交接地点" placeholder="选择交接点" v-model="form.point_id" :options="points.map(point=>({value:point.id,label:point.name+(point.mine ? ' · 自定义' : '')}))" searchable :disabled="busy"/>
          <button class="btn ghost" type="button" :disabled="busy" @click="pointError='';showPoint=true"><ui-icon name="plus" :size="16"/>自定义</button>
        </div>
      </div>

      <div class="field publish-remark-field"><label for="publish-remark">使用情况<span>{{ form.remark.length }}/200</span></label><textarea id="publish-remark" v-model="form.remark" maxlength="200" placeholder="描述笔记、折痕、缺页等情况，也可以留下一段读书记忆。" :disabled="busy"></textarea></div>
      <div class="publish-checks"><label :class="{checked:form.has_notes}"><input type="checkbox" v-model="form.has_notes" :disabled="busy"/>有笔记 / 标注</label><label :class="{checked:form.missing_pages}"><input type="checkbox" v-model="form.missing_pages" :disabled="busy"/>存在缺页</label><label :class="{checked:form.negotiable}"><input type="checkbox" v-model="form.negotiable" :disabled="busy"/>可以议价</label></div>

      <div class="publish-submit-area"><p v-if="submitError" class="publish-error" role="alert">{{ submitError }}</p><div class="publish-submit-row"><span><ui-icon name="shield" :size="16"/>如实描述 · 售价不超过原价 70%</span><button class="btn publish-submit" type="submit" :disabled="busy || selecting">{{ uploading ? '照片上传中…' : busy ? '正在发布…' : selecting ? '正在获取价格…' : '发布书籍' }}<ui-icon name="arrow" :size="17"/></button></div></div>
      </section>
    </form>

    <div class="modal-mask" v-if="showPoint" @click.self="!busy && (showPoint=false)">
      <form class="modal publish-point-modal" aria-labelledby="publish-point-title" :aria-busy="busy" @submit.prevent="createPoint" novalidate>
        <header class="publish-point-modal-heading"><div><ui-icon name="pin" :size="21"/><h3 id="publish-point-title">自定义交接点</h3></div><button class="publish-point-close" type="button" aria-label="关闭自定义交接点" :disabled="busy" @click="showPoint=false"><ui-icon name="close" :size="17"/></button></header>
        <div class="field"><label for="publish-point-name">交接点名称<span>必填</span></label>
          <input id="publish-point-name" v-model="np.name" maxlength="40" placeholder="如：3 号宿舍楼门口" :disabled="busy" data-dialog-focus />
        </div>
        <div class="field"><label for="publish-point-location">位置描述<span>选填</span></label>
          <input id="publish-point-location" v-model="np.location" maxlength="120" placeholder="如：东区 3 号楼一层门厅" :disabled="busy" />
        </div>
        <div class="publish-point-times">
          <div class="field"><label for="publish-point-open">开放时间</label><input id="publish-point-open" type="time" v-model="np.open_time" :disabled="busy" /></div>
          <div class="field"><label for="publish-point-close">关闭时间</label><input id="publish-point-close" type="time" v-model="np.close_time" :disabled="busy" /></div>
        </div>
        <p class="publish-point-note"><ui-icon name="shield" :size="16"/>仅自己可见，最多 5 个；交接仍需在平台核销。</p>
        <p v-if="pointError" class="publish-error" role="alert">{{ pointError }}</p>
        <footer class="publish-point-footer"><button class="btn ghost" type="button" :disabled="busy" @click="showPoint=false">取消</button><button class="btn" type="submit" :disabled="busy">{{ busy ? '创建中…' : '创建并使用' }}</button></footer>
      </form>
    </div>
  </div>`,
  setup() {
    const kw = ref("");
    const books = ref([]);
    const selected = ref(null);
    const suggest = ref({});
    const conditions = ref([]);
    const points = ref([]);
    const showPoint = ref(false);
    const pointError = ref("");
    const dragging = ref(false);
    const uploading = ref(false);
    const uploadProgress = reactive({ done:0, total:0 });
    const uploadError = ref("");
    const submitError = ref("");
    const searchError = ref("");
    const searching = ref(false);
    const searched = ref(false);
    const selecting = ref(false);
    const np = reactive({ name: "", location: "", open_time: "08:00", close_time: "20:00" });
    const form = reactive({
      condition_level: "九成新", price: 0, point_id: null, remark: "",
      has_notes: false, missing_pages: false, negotiable: true, images: [],
    });

    const { busy, run } = useBusy();
    let kwTimer = null;
    let catalogSequence = 0;
    function onKwInput() { catalogSequence++; selected.value = null; suggest.value = {}; books.value = []; searched.value=false; searching.value=false; selecting.value=false; searchError.value=""; clearTimeout(kwTimer); kwTimer = setTimeout(searchBook, 300); }
    function removeImg(i) { if (!busy.value) form.images.splice(i, 1); }
    async function searchBook() {
      if (!kw.value) { books.value = []; return; }
      const request = ++catalogSequence;
      searching.value = true;
      searchError.value = "";
      try {
        const d = await api("/catalog/books?keyword=" + encodeURIComponent(kw.value));
        if (request !== catalogSequence) return;
        books.value = d.items.slice(0, 8);
        searched.value = true;
      } catch (e) { if (request === catalogSequence) searchError.value=e.message; }
      finally { if (request === catalogSequence) searching.value=false; }
    }
    async function pick(b) {
      clearTimeout(kwTimer);
      const request = ++catalogSequence;
      selected.value = b; books.value = []; kw.value = b.title;
      searching.value = false; selecting.value = true; searchError.value = ""; suggest.value = {};
      try {
        const result = await api("/listings/price-suggest?book_id=" + b.id);
        if (request !== catalogSequence) return;
        suggest.value = result;
        form.price = result.max;
      }
      catch (e) { if (request === catalogSequence) searchError.value=e.message; }
      finally { if (request === catalogSequence) selecting.value=false; }
    }
    function upload(e) {
      const input = e.target;
      const files = Array.from(input.files || []);
      input.value = "";
      return uploadFiles(files);
    }
    function onDragOver(event) {
      if (!busy.value) dragging.value = true;
      if (event.dataTransfer) event.dataTransfer.dropEffect = busy.value ? "none" : "copy";
    }
    function onDrop(event) {
      dragging.value = false;
      if (!busy.value) return uploadFiles(Array.from(event.dataTransfer?.files || []));
    }
    function uploadFiles(files) {
      if (busy.value || !files.length) return;
      return run(async () => {
        uploading.value = true;
        uploadError.value = "";
        uploadProgress.done = 0; uploadProgress.total = files.length;
        let uploaded = 0;
        const failures = [];
        try {
        for (const f of files) {
          if (!/\.(jpe?g|png|webp)$/i.test(f.name) || f.size > 5 * 1024 * 1024) {
            failures.push(f.name+"：请选择不超过 5MB 的 JPG、PNG 或 WebP 图片");
            uploadProgress.done++;
            continue;
          }
          const fd = new FormData(); fd.append("file", f);
          try { const d = await apiForm("/upload", fd); form.images.push(d.url); uploaded++; }
          catch (err) { failures.push(f.name+"："+err.message); }
          finally { uploadProgress.done++; }
        }
        } finally { uploading.value = false; uploadError.value = failures.join("；"); }
        if (uploaded) setNotice("已上传 " + uploaded + " 张实物照片");
      });
    }
    function submit() {
      if (busy.value || selecting.value) return;
      submitError.value = "";
      if (!selected.value) { submitError.value = "请先从教材目录选择一本书"; document.getElementById("publish-book")?.focus(); return; }
      if (!form.images.length) { uploadError.value = "请至少上传 1 张实物照片"; document.querySelector('.publish-page input[type="file"]')?.focus(); return; }
      if (!form.point_id) { submitError.value = "请选择交接点"; return; }
      if (!Number.isFinite(form.price) || form.price < 0) { submitError.value = "请填写有效的转让价格"; return; }
      if (selected.value.price > 0 && form.price > selected.value.price * 0.7) { submitError.value = "转让价格不能超过原价的 70%"; return; }
      return run(async () => {
        const d = await api("/listings", {
          method: "POST",
          body: { book_id: selected.value.id, condition_level: form.condition_level, price: form.price,
                  point_id: form.point_id, remark: form.remark, has_notes: form.has_notes,
                  missing_pages: form.missing_pages, negotiable: form.negotiable, images: form.images },
        });
        setNotice(d.matched_wanted ? `发布成功，已匹配 ${d.matched_wanted} 条求购` : "发布成功");
        go("me");
      }).catch((e) => { submitError.value=e.message; });
    }
    function createPoint() {
      if (busy.value) return;
      pointError.value = "";
      if (!np.name.trim()) { pointError.value = "请填写交接点名称"; document.getElementById("publish-point-name")?.focus(); return; }
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(np.open_time) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(np.close_time)) { pointError.value = "请填写完整的开放和关闭时间"; return; }
      if (np.open_time >= np.close_time) { pointError.value = "关闭时间需要晚于开放时间"; return; }
      return run(async () => {
        const p = await api("/handoff/points/mine", { method: "POST", body: { ...np, name: np.name.trim() } });
        points.value = await api("/handoff/points");
        form.point_id = p.id;
        showPoint.value = false;
        np.name = ""; np.location = "";
        setNotice("已创建自定义交接点《" + p.name + "》");
      }).catch((e) => { pointError.value = e.message; });
    }
    onMounted(async () => {
      try {
        conditions.value = await api("/search/conditions");
        points.value = await api("/handoff/points");
        if (points.value.length) form.point_id = points.value[0].id;
      } catch (e) { setError(e.message); }
    });
    onUnmounted(() => { clearTimeout(kwTimer); catalogSequence++; });
    return { kw, books, selected, suggest, conditions, points, form, busy, showPoint, pointError, np,
             dragging, uploading, uploadProgress, uploadError, submitError, searchError, searching, searched, selecting,
             onKwInput, removeImg, searchBook, pick, upload, onDragOver, onDrop, submit, createPoint, go };
  },
};
