const ICON_PATHS = {
  book: '<path d="M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2V4Z"/><path d="M12 6v15M6 8l3 1M6 12l3 1M15 9l3-1M15 13l3-1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  "arrow-up": '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  compose: '<path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M16 3l5 5M10 14l1-5 7-7 5 5-7 7-6 1Z"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  "message-plus": '<path d="M21 11a9 9 0 0 1-9 9H3l1.5-4A9 9 0 1 1 21 11Z"/><path d="M12 7v8M8 11h8"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M12 2V1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  leaf: '<path d="M20 3C8 2 2 8 6 16c8 4 14-2 14-13Z"/><path d="M3 21 16 8"/>',
  cap: '<path d="m2 8 10-5 10 5-10 5L2 8Z"/><path d="M6 10v7c4 3 8 3 12 0v-7M22 8v8"/>',
  hands: '<path d="m2 8 4-4 5 3 3-2 8 5-5 9-4 1-8-6-3-6Z"/><path d="m6 4 5 3-4 5 3 2 5-4 5 4M12 15l4 4M9 17l3 3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  shield: '<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  filter: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>',
  camera: '<path d="M3 6h4l2-3h6l2 3h4v15H3V6Z"/><circle cx="12" cy="13" r="4"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5"/>',
  message: '<path d="M21 3H3v14h5l4 4 4-4h5V3Z"/><path d="M7 8h10M7 12h7"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v13h14V9M10 22v-8h4v8"/>',
  order: '<rect x="5" y="3" width="14" height="19" rx="2"/><path d="M9 3V1h6v2M9 8h6M9 12h6M9 16h4"/>',
  star: '<path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5L6 21l1-6.5-5-5 7-1L12 2Z"/>',
  logout: '<path d="M10 3H3v18h7M8 12h14m-5-5 5 5-5 5"/>',
  spark: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 4 12 8-12 8V4Z"/>',
  diagonal: '<path d="M5 19 19 5M5 5h14v14"/>',
};

const UiIcon = {
  props: { name: { type: String, default: "book" }, size: { type: [Number, String], default: 20 } },
  computed: { paths() { return ICON_PATHS[this.name] || ICON_PATHS.book; } },
  template: '<svg class="ui-icon" :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="paths"></svg>',
};

// 筛选和模型选择共用一个菜单，保留选项原始值（如数字课程 ID）。
let selectSequence = 0;
const UiSelect = {
  props: {
    modelValue: { type: [String, Number], default: "" },
    options: { type: Array, default: () => [] },
    label: { type: String, required: true },
    placeholder: { type: String, default: "" },
    searchable: Boolean,
    centered: Boolean,
    disabled: Boolean,
    align: { type: String, default: "start" },
  },
  emits: ["update:modelValue", "change"],
  template: `
    <div class="ui-select" :class="{'is-centered': centered}">
      <button :id="triggerId" ref="trigger" type="button" class="ui-select-trigger" :class="{'is-open': open}" :disabled="disabled || !choices.length" :title="selectedLabel" :aria-label="label + '：' + selectedLabel" aria-haspopup="listbox" :aria-expanded="open" :aria-controls="open ? popupId + '-options' : null" @click="toggle" @keydown.down.prevent="show" @keydown.up.prevent="show"><span>{{ selectedLabel }}</span><ui-icon name="chevron" :size="15"/></button>
      <teleport to="body">
        <div v-if="open" ref="popup" :id="popupId" class="ui-select-popup" :class="{'is-centered': centered}" :data-select-owner="triggerId" :style="popupStyle" @keydown="handleKey">
          <div v-if="searchable" class="search-control ui-select-search"><ui-icon name="search" :size="16"/><input ref="searchInput" v-model="keyword" type="search" :aria-label="'搜索' + label" :placeholder="'搜索' + label" autocomplete="off"/></div>
          <div class="ui-select-options" :id="popupId + '-options'" role="listbox" :aria-label="label"><button v-for="option in filtered" :key="option.value" type="button" role="option" :aria-selected="option.value===modelValue" :disabled="option.disabled" tabindex="-1" @click="choose(option.value)"><span>{{ option.label }}</span><ui-icon v-if="option.value===modelValue" name="check" :size="17"/></button></div>
          <p v-if="!filtered.length" class="ui-select-empty" role="status">没有匹配的选项</p>
        </div>
      </teleport>
    </div>`,
  setup(props, { emit }) {
    const triggerId = "ui-select-" + ++selectSequence;
    const popupId = triggerId + "-popup";
    const trigger = ref(null);
    const popup = ref(null);
    const searchInput = ref(null);
    const open = ref(false);
    const keyword = ref("");
    const popupStyle = ref({});
    const choices = computed(() => props.options.map(option => typeof option === "object" ? option : { value: option, label: String(option) }));
    const selectedLabel = computed(() => {
      if (props.modelValue === "" && props.placeholder) return props.placeholder;
      return choices.value.find(option => option.value === props.modelValue)?.label || props.placeholder || "请选择";
    });
    const filtered = computed(() => choices.value.filter(option => String(option.label).toLowerCase().includes(keyword.value.trim().toLowerCase())));
    async function show() {
      if (props.disabled || !choices.value.length || !trigger.value) return;
      const anchor = trigger.value.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight;
      const width = Math.min(Math.max(anchor.width, 250), 360, viewportWidth - 24);
      const above = anchor.top - 20;
      const below = viewportHeight - anchor.bottom - 20;
      const desiredHeight = Math.min(320, choices.value.length * 44 + 14 + (props.searchable ? 56 : 0));
      const placeAbove = above >= desiredHeight && below < desiredHeight || above > below;
      const left = props.align === "end" ? anchor.right - width : anchor.left;
      popupStyle.value = {
        width: width + "px", left: Math.max(12, Math.min(left, viewportWidth - width - 12)) + "px",
        maxHeight: Math.max(44, Math.min(320, placeAbove ? above : below)) + "px",
        ...(placeAbove ? { bottom: viewportHeight - anchor.top + 8 + "px" } : { top: anchor.bottom + 8 + "px" }),
      };
      keyword.value = "";
      open.value = true;
      await nextTick();
      if (!open.value) return;
      const target = props.searchable ? searchInput.value : (popup.value?.querySelector('[aria-selected="true"]:not(:disabled)') || popup.value?.querySelector('[role="option"]:not(:disabled)'));
      target?.focus();
    }
    function close(restoreFocus = false) {
      open.value = false;
      if (restoreFocus) trigger.value?.focus({ preventScroll: true });
    }
    function toggle() { if (open.value) close(); else show(); }
    function choose(value) {
      if (props.disabled) return;
      if (value !== props.modelValue) { emit("update:modelValue", value); emit("change", value); }
      close(true);
    }
    function handleKey(event) {
      if (event.isComposing || event.keyCode === 229) return;
      const editing = event.target === searchInput.value;
      if (event.key === "Escape") {
        event.preventDefault(); event.stopPropagation(); close(true);
      } else if (event.key === "Tab") {
        close(true);
      } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) && !(editing && ["Home", "End"].includes(event.key))) {
        event.preventDefault();
        const options = [...popup.value.querySelectorAll('[role="option"]:not(:disabled)')];
        const current = options.indexOf(document.activeElement);
        const index = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : current === -1 ? (event.key === "ArrowDown" ? 0 : options.length - 1) : (current + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
        options[index]?.focus();
      } else if (editing && event.key === "Enter") {
        event.preventDefault();
        popup.value.querySelector('[role="option"]:not(:disabled)')?.click();
      }
    }
    function dismiss(event) {
      if (open.value && !trigger.value?.contains(event.target) && !popup.value?.contains(event.target)) close();
    }
    function dismissOnScroll(event) {
      if (open.value && !(event.target instanceof Node && popup.value?.contains(event.target))) close();
    }
    watch(() => props.disabled, disabled => { if (disabled) close(); });
    onMounted(() => {
      document.addEventListener("pointerdown", dismiss);
      document.addEventListener("focusin", dismiss);
      window.addEventListener("scroll", dismissOnScroll, true);
      window.addEventListener("resize", dismissOnScroll);
    });
    onUnmounted(() => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      window.removeEventListener("scroll", dismissOnScroll, true);
      window.removeEventListener("resize", dismissOnScroll);
    });
    return { triggerId, popupId, trigger, popup, searchInput, open, keyword, popupStyle, choices, selectedLabel, filtered, show, toggle, choose, handleKey };
  },
};

const BookCover = {
  props: { title: { type: String, default: "等你翻开的一本书" }, src: { type: String, default: "" }, fallbackSrc: { type: String, default: "" }, edition: { type: String, default: "" }, caption: { type: String, default: "" } },
  data() { return { failed: [], squareCover: false }; },
  watch: { src() { this.failed = []; this.squareCover = false; }, fallbackSrc() { this.failed = []; this.squareCover = false; } },
  computed: {
    activeSource() { return [this.src, this.fallbackSrc].find(source => source && !this.failed.includes(source)) || ""; },
    sourceCaption() { return this.activeSource ? (this.activeSource === this.src ? this.caption : "教材目录封面") : "暂无可用封面"; },
  },
  template: `
    <div class="book-jacket" :class="{'no-cover': !activeSource}">
      <img v-if="activeSource" :src="activeSource" :class="{'catalog-cover': squareCover && activeSource.startsWith('/static/covers/')}" :alt="title + ' · ' + (sourceCaption || '书籍封面')" loading="lazy" @load="squareCover = Math.abs($event.target.naturalWidth / $event.target.naturalHeight - 1) < 0.05" @error="failed.push(activeSource)" />
      <div v-else class="cover-missing" role="img" :aria-label="title + '，封面待补充'">
        <ui-icon name="book" :size="30"/><span>封面待补充</span><small>{{ title }}</small>
      </div>
      <span v-if="caption" class="cover-caption">{{ sourceCaption }}</span>
    </div>`,
};

const ReadingCard = {
  props: { item: { type: Object, required: true } },
  emits: ["discover"],
  template: `
    <article class="book-card reading-card motion-card" v-spotlight :data-book-number="item.isbn">
      <button class="book-card-visual" v-tilt @click="$emit('discover',item)" :aria-label="'查看教材：'+item.title"><span class="book-stage-label">THE CAMPUS SHELF</span><book-cover :title="item.title" :src="item.cover"/><span class="book-stage-number">No. {{ item.isbn.slice(-3) }}</span></button>
      <div class="book-card-content"><span class="reading-category">{{ item.category_name }}</span><button class="book-card-title" @click="$emit('discover',item)">{{ item.title }}</button><p class="reading-edition">编号 {{ item.isbn }}<br/>{{ item.edition || '版次以实物为准' }}</p><button class="reading-discover" @click="$emit('discover',item)">{{ item.on_sale_count ? '查看 '+item.on_sale_count+' 个在架货源' : '查看教材 · 收藏求购' }}<ui-icon name="arrow" :size="15"/></button></div>
    </article>`,
};

const BookCard = {
  props: { item: { type: Object, required: true }, saved: Boolean, busy: Boolean },
  emits: ["open", "favorite"],
  template: `
    <article class="book-card motion-card" v-spotlight>
      <button class="book-card-visual" v-tilt @click="$emit('open', item)" :aria-label="'查看' + item.book_title">
        <book-cover :title="item.book_title" :src="item.images?.[0] || item.cover || ''" :fallback-src="item.cover || ''" />
        <span class="condition-stamp">{{ item.condition_level }}</span>
      </button>
      <button class="save-book" :class="{saved}" :aria-label="(saved ? '取消收藏' : '收藏') + item.book_title" :aria-pressed="saved" :disabled="busy" @click="$emit('favorite', item)"><ui-icon name="heart" :size="18" /></button>
      <div class="book-card-content">
        <button class="book-card-title" @click="$emit('open', item)">{{ item.book_title }}</button>
        <div class="book-card-price"><strong><small>¥</small>{{ fmtPrice(item.price) }}</strong><del v-if="item.original_price > item.price">¥{{ fmtPrice(item.original_price) }}</del><span v-if="item.negotiable">可议价</span></div>
        <p class="book-card-location"><ui-icon name="pin" :size="13" />{{ item.point_name || '校内交接' }}</p>
        <div class="book-card-seller"><span class="mini-avatar">{{ (item.seller_name || '同学').slice(-2, -1) || '书' }}</span><span>{{ item.seller_name || '书循同学' }}</span><span class="seller-dot"></span><span>校内书友</span></div>
      </div>
    </article>`,
};
