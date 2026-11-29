/* 对话只保留在本次浏览期间，切换站内页面不会清空。 */
let assistantSessionSequence = 0;
let assistantTurnSequence = 0;
const assistantState = reactive({ sessions: [], activeId: null });

function createAssistantSession(book = null) {
  const session = {
    id: ++assistantSessionSequence, title: "新对话", turns: [], draft: "",
    bookId: book?.id || null, bookTitle: book?.title || "",
  };
  assistantState.sessions.unshift(session);
  assistantState.activeId = session.id;
  return assistantState.sessions[0];
}

function openAssistant(book = null) {
  if (book?.id) {
    const session = assistantState.sessions.find(item => item.bookId === book.id);
    if (session) assistantState.activeId = session.id;
    else createAssistantSession(book);
  }
  go("assistant" + (book?.id ? "?book=" + book.id : ""));
}

const AssistantView = {
  template: `
  <div class="assistant-page" :class="{'sidebar-collapsed': sidebarCollapsed}">
    <aside class="assistant-sidebar" aria-label="助手对话">
      <div class="assistant-sidebar-top"><div class="assistant-sidebar-brand"><span class="assistant-mark"><ui-icon name="spark" :size="28"/></span><b>小循</b></div><button ref="historySearchToggle" class="assistant-sidebar-icon assistant-search-toggle" :aria-expanded="historySearchOpen" aria-controls="assistant-history-search" aria-label="搜索最近对话" title="搜索最近对话" @click="toggleHistorySearch"><ui-icon name="search" :size="21"/></button><button class="assistant-sidebar-icon" :aria-expanded="!sidebarCollapsed" :aria-label="sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'" :title="sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'" @click="toggleSidebar"><ui-icon name="sidebar" :size="21"/></button></div>
      <button class="assistant-new-chat" :disabled="busy" aria-label="开启新对话" title="开启新对话" @click="newChat"><ui-icon name="message-plus" :size="20"/><span>开启新对话</span></button>
      <div v-if="historySearchOpen && !sidebarCollapsed" class="assistant-history-search" id="assistant-history-search"><label class="sr-only" for="assistant-history-keyword">搜索对话标题</label><ui-icon name="search" :size="17"/><input id="assistant-history-keyword" ref="historySearchInput" v-model="historyKeyword" type="search" placeholder="搜索对话标题" autocomplete="off" maxlength="100" @keydown.esc.prevent="toggleHistorySearch"/><button type="button" class="assistant-sidebar-icon" aria-label="关闭对话搜索" title="关闭搜索 · Esc" @click="toggleHistorySearch"><ui-icon name="close" :size="16"/></button></div>
      <div class="assistant-history"><h2>最近对话</h2><p v-if="historyKeyword.trim() && !filteredSessions.length" class="assistant-history-empty" role="status">没有找到相关对话</p><button v-for="item in filteredSessions" :key="item.id" :class="{active: item.id===session.id}" :disabled="busy" :aria-current="item.id===session.id ? 'true' : null" :title="sessionTitle(item)" @click="selectSession(item.id)"><span>{{ sessionTitle(item) }}</span></button></div>
      <div class="assistant-sidebar-bottom"><a href="#/market?mode=course"><ui-icon name="book" :size="18"/>去集市按课程找书<ui-icon name="chevron" :size="14"/></a><p>对话仅保留在本次浏览中，<br/>刷新页面后清空。</p></div>
    </aside>
    <section class="assistant-workspace" aria-labelledby="assistant-page-title">
      <h1 class="sr-only" id="assistant-page-title">小循智能助手</h1>
      <div class="assistant-mobile-toolbar"><button class="icon-button" :disabled="busy" @click="newChat" aria-label="开启新对话" title="开启新对话"><ui-icon name="compose" :size="20"/></button></div>
      <div class="assistant-stage" :class="{'is-empty': !session.turns.length}">
        <div class="assistant-scroll" ref="scrollArea">
          <div v-if="!session.turns.length" class="assistant-welcome"><span class="assistant-welcome-mark"><ui-icon name="spark" :size="31"/></span><h2>{{ session.bookId ? '这本书，一起聊聊。' : '今天，想找一本什么书？' }}</h2><div class="assistant-starters"><button v-for="starter in starters" :key="starter.question" :disabled="busy" @click="useStarter(starter.question)"><ui-icon :name="starter.icon" :size="17"/>{{ starter.title }}</button></div></div>
          <div v-else class="assistant-conversation" role="log" aria-label="与小循的对话" aria-live="polite" aria-relevant="additions text">
            <article class="assistant-turn" v-for="turn in session.turns" :key="turn.id">
              <div class="assistant-user"><span class="sr-only">你</span><p>{{ turn.question }}</p></div>
              <div class="assistant-response"><div class="assistant-speaker"><span><ui-icon name="spark" :size="17"/></span><b>小循</b></div>
                <template v-if="turn.response">
                  <p class="assistant-model-note" v-if="turn.response.model!==turn.request.model">所选模型暂忙，本次由 {{ turn.response.model }} 回答。</p>
                  <p class="assistant-answer">{{ turn.response.answer }}</p>
                  <div v-if="turn.response.books.length" class="assistant-books"><a v-for="book in turn.response.books" :key="book.id" :href="'#/book/'+book.id" :aria-label="'查看 '+book.title"><book-cover :title="book.title" :src="book.cover"/><div><span class="assistant-category">{{ book.category_name }}</span><h3>{{ book.title }}</h3><p>{{ book.edition || '版次请核对实物' }}</p><span v-if="book.on_sale_count && book.min_price != null" class="assistant-book-price">¥{{ fmtPrice(book.min_price) }}<small>起 · {{ book.on_sale_count }} 个在架货源</small></span><span v-else class="assistant-no-stock">暂无在架 · 可收藏求购</span></div><ui-icon name="chevron" :size="16"/></a></div>
                  <details class="assistant-source"><summary>参考平台公开资料 · {{ checkedTime(turn.response.checked_at) }} 核对</summary><p>本次参考 {{ turn.response.catalog_count }} 本候选书目、课程关联、在架信息和交易规则。请到详情页核对价格、版次与货源，成色以实物为准。回答模型：{{ turn.response.model }}。</p></details>
                  <div class="assistant-followups" v-if="turn===session.turns.at(-1)"><button v-for="question in turn.response.suggestions" :key="question" :disabled="!ready || busy" @click="send(question)">{{ question }}<ui-icon name="arrow" :size="14"/></button></div>
                </template>
                <div v-else-if="busy && turn.id===activeTurnId" class="assistant-thinking" role="status"><span><i></i><i></i><i></i></span><p>正在查找书目，整理建议…</p><small v-if="takingLong">这次稍久一些，你可以停止等待后重新提问。</small></div>
                <div v-else-if="turn.error" class="assistant-error" role="alert"><p>{{ turn.error }}</p><button class="text-button" :disabled="busy || !ready" @click="runTurn(turn)">重新回答 <ui-icon name="arrow" :size="14"/></button><a href="#/market">去集市看看</a></div>
              </div>
            </article>
          </div>
        </div>
        <div class="assistant-composer-area">
          <div class="assistant-offline" v-if="statusError || (configuration && !configuration.enabled)" role="status"><p>{{ statusError || '小循暂未连接 AI 服务。你仍可以去集市按课程找书。' }}</p><div><button v-if="statusError" class="text-button" @click="loadStatus">重新连接</button><a href="#/market?mode=course">课程找书 <ui-icon name="arrow" :size="14"/></a></div></div>
          <form class="assistant-composer" @submit.prevent="send()">
            <div v-if="session.bookId" class="assistant-context"><ui-icon name="book" :size="16"/><span>正在聊：{{ session.bookTitle || '当前书籍' }}</span><button type="button" class="icon-button" aria-label="移除当前书籍上下文" @click="removeContext"><ui-icon name="close" :size="16"/></button></div>
            <label class="sr-only" for="assistant-input">向小循提问，告诉它你的课程、兴趣或预算</label><textarea id="assistant-input" ref="inputArea" v-model="session.draft" placeholder="问问小循，关于书、课程，或下一次阅读…" rows="2" maxlength="1000" @input="resizeInput" @keydown="handleKey"></textarea>
            <div class="assistant-composer-bar"><span class="assistant-composer-caption"><ui-icon name="shield" :size="14"/>基于书循公开书目</span><div class="assistant-composer-actions"><span class="assistant-input-count" v-if="session.draft.length > 800">{{ session.draft.length }}/1000</span>
              <ui-select v-if="configuration?.models?.length > 1" class="assistant-model-picker" label="AI 模型" v-model="selectedModel" :options="configuration.models" :disabled="busy" align="end"/>
              <span v-else-if="configuration?.model" class="assistant-model-name" :title="configuration.model">{{ configuration.model }}</span><button v-if="busy" type="button" class="assistant-send stop" @click="stopWaiting" aria-label="停止等待回答"><span class="assistant-stop-icon"></span></button><button v-else type="submit" class="assistant-send" :disabled="!ready || !session.draft.trim()" aria-label="发送给小循"><ui-icon name="arrow-up" :size="22"/></button></div></div>
          </form>
          <p class="assistant-footnote">AI 建议仅供参考，请核对教材版次与在架信息。<span>Enter 发送 · Shift + Enter 换行</span></p>
          <div class="assistant-mobile-history" v-if="recentSessions.length && state.sessions.length > 1"><label for="assistant-session">最近对话</label><select id="assistant-session" :value="session.id" :disabled="busy" @change="selectSession(Number($event.target.value))"><option v-for="item in state.sessions" :key="item.id" :value="item.id">{{ sessionTitle(item) }}</option></select></div>
        </div>
      </div>
    </section>
  </div>`,
  setup() {
    const state = assistantState;
    if (!state.sessions.some(item => item.id === state.activeId)) createAssistantSession();
    const session = computed(() => state.sessions.find(item => item.id === state.activeId));
    const recentSessions = computed(() => state.sessions.filter(item => item.turns.length || item.bookId || item.draft));
    const sidebarCollapsed = ref(false);
    const historySearchOpen = ref(false);
    const historyKeyword = ref("");
    const historySearchInput = ref(null);
    const historySearchToggle = ref(null);
    const filteredSessions = computed(() => recentSessions.value.filter(item => sessionTitle(item).toLowerCase().includes(historyKeyword.value.trim().toLowerCase())));
    const configuration = ref(null);
    const statusError = ref("");
    const selectedModel = ref("");
    const busy = ref(false);
    const activeTurnId = ref(null);
    const takingLong = ref(false);
    const scrollArea = ref(null);
    const inputArea = ref(null);
    const ready = computed(() => !!configuration.value?.enabled && !statusError.value);
    let controller = null;
    let mounted = true;
    const starters = computed(() => [
      session.value.bookId
        ? { icon: "book", title: "聊聊这本书", question: "帮我看看当前这本书，关联什么课程？选购时要核对什么？" }
        : { icon: "cap", title: "按课程找教材", question: "我是计算机专业，想找数据结构相关教材，有什么可选？" },
      { icon: "search", title: "预算内挑好书", question: "预算30元，有哪些在架教材值得看看？请说明推荐理由。" },
      { icon: "leaf", title: "课外阅读推荐", question: "想在课余读点人文类的书，目录里有什么推荐？" },
      { icon: "hands", title: "了解校园交易", question: "第一次在书循卖旧教材，怎么定价、发布和交接？" },
    ]);

    async function loadStatus() {
      statusError.value = "";
      try {
        configuration.value = await api("/assistant/status");
        if (!configuration.value.models.includes(selectedModel.value)) selectedModel.value = configuration.value.model;
      } catch (error) {
        statusError.value = "暂时连接不上小循，请稍后再试。";
      }
    }
    async function scrollDown() {
      await nextTick();
      if (scrollArea.value) scrollArea.value.scrollTop = scrollArea.value.scrollHeight;
    }
    async function resizeInput() {
      await nextTick();
      if (!inputArea.value) return;
      inputArea.value.style.height = "auto";
      inputArea.value.style.height = Math.min(160, inputArea.value.scrollHeight) + "px";
    }
    function focusInput() { nextTick(() => inputArea.value?.focus()); }
    function sessionTitle(item) {
      return item.turns.length ? item.title : item.bookTitle || item.draft.trim().slice(0, 28) || "新对话";
    }
    function toggleHistorySearch() {
      historySearchOpen.value = !historySearchOpen.value;
      historyKeyword.value = "";
      nextTick(() => (historySearchOpen.value ? historySearchInput.value : historySearchToggle.value)?.focus());
    }
    function toggleSidebar() {
      sidebarCollapsed.value = !sidebarCollapsed.value;
      historySearchOpen.value = false;
      historyKeyword.value = "";
    }
    function selectSession(id) {
      if (busy.value || !state.sessions.some(item => item.id === id)) return;
      state.activeId = id;
      go("assistant");
      resizeInput();
      scrollDown();
    }
    function newChat() {
      if (busy.value) return;
      const empty = state.sessions.find(item => !item.turns.length && !item.bookId && !item.draft);
      if (empty) state.activeId = empty.id;
      else createAssistantSession();
      go("assistant");
      resizeInput();
      focusInput();
    }
    function removeContext() {
      session.value.bookId = null;
      session.value.bookTitle = "";
      go("assistant");
    }
    function history() {
      const messages = session.value.turns.filter(turn => turn.response).flatMap(turn => [
        { role: "user", content: turn.question }, { role: "assistant", content: turn.response.answer, book_ids: turn.response.books.map(book => book.id) },
      ]).slice(-8);
      while (messages.reduce((total, message) => total + message.content.length, 0) > 6000) messages.splice(0, 2);
      return messages;
    }
    function useStarter(question) {
      session.value.draft = question;
      resizeInput();
      focusInput();
    }
    function send(question) {
      const content = (typeof question === "string" ? question : session.value.draft).trim();
      if (busy.value || !ready.value || !content || content.length > 1000) return;
      const turn = {
        id: ++assistantTurnSequence, question: content, response: null, error: "",
        request: { message: content, history: history(), book_id: session.value.bookId, model: selectedModel.value },
      };
      if (!session.value.turns.length) session.value.title = content.slice(0, 28);
      session.value.turns.push(turn);
      session.value.draft = "";
      runTurn(session.value.turns.at(-1));
      resizeInput();
      focusInput();
    }
    async function runTurn(turn) {
      if (busy.value || !ready.value) return;
      busy.value = true;
      activeTurnId.value = turn.id;
      turn.error = "";
      takingLong.value = false;
      const active = new AbortController();
      controller = active;
      turn.request.model = selectedModel.value;
      const longTimer = setTimeout(() => { takingLong.value = true; }, 10000);
      const timeout = setTimeout(() => active.abort(), (configuration.value.request_timeout_seconds || 55) * 1000);
      scrollDown();
      try {
        const response = await fetch(API + "/assistant/chat", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(turn.request), signal: active.signal,
        });
        const envelope = await response.json();
        if (!response.ok || envelope.code !== 0) throw new Error(envelope.msg || "问题未能提交，请缩短后重试。");
        if (!active.signal.aborted) turn.response = envelope.data;
      } catch (error) {
        if (!turn.error) turn.error = active.signal.aborted ? "等待已结束，可以重新回答，或把问题说得更简短一些。" : error instanceof TypeError ? "网络暂时不畅，请检查连接后重新回答。" : error.message;
      } finally {
        clearTimeout(longTimer);
        clearTimeout(timeout);
        if (controller === active) {
          controller = null;
          busy.value = false;
          activeTurnId.value = null;
          takingLong.value = false;
          if (mounted) scrollDown();
        }
      }
    }
    function stopWaiting() {
      const turn = session.value.turns.find(item => item.id === activeTurnId.value);
      if (turn && busy.value) turn.error = "已停止等待。你可以修改问题，或重新回答。";
      controller?.abort();
    }
    function handleKey(event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        send();
      }
    }
    function checkedTime(value) {
      return new Date(value).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    }
    onMounted(async () => {
      loadStatus();
      const bookId = Number(store.route.params.book);
      if (Number.isSafeInteger(bookId) && bookId > 0 && session.value.bookId !== bookId) {
        try {
          const book = await api("/catalog/books/" + bookId);
          if (mounted) {
            const existing = state.sessions.find(item => item.bookId === book.id);
            if (existing) state.activeId = existing.id;
            else createAssistantSession(book);
          }
        } catch (error) { if (mounted) setError("未能加载这本书，你仍可以直接向小循提问。"); }
      }
      resizeInput();
      scrollDown();
    });
    onUnmounted(() => {
      mounted = false;
      controller?.abort();
    });
    return { state, session, recentSessions, sidebarCollapsed, historySearchOpen, historyKeyword, historySearchInput, historySearchToggle, filteredSessions,
      configuration, statusError, selectedModel, busy, activeTurnId, takingLong, scrollArea, inputArea,
      ready, starters, loadStatus, sessionTitle, toggleHistorySearch, toggleSidebar, selectSession, newChat, removeContext, useStarter, resizeInput, send, runTurn, stopWaiting, handleKey, checkedTime, fmtPrice };
  },
};
