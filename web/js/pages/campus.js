const CampusView = {
  template: `
  <div class="container campus-page">
    <section v-if="page==='news'" class="campus-news" aria-labelledby="campus-news-title">
      <header class="campus-news-heading">
        <div class="campus-news-intro">
          <h1 id="campus-news-title">校园里的新鲜事，<br/><span>正在发生。</span></h1>
          <p>在成信大，关注学术与科研的新进展，<br class="campus-desktop-break"/>也为阅读、分享和校园生活留一点时间。</p>
          <button class="btn campus-news-jump" @click="scrollToSection('campus-headlines')">阅读校园要闻<ui-icon name="arrow" :size="18"/></button>
        </div>
        <div class="campus-news-cover"><img src="./assets/campus/bell_tower.webp" alt="成都信息工程大学蓝天与绿树间的钟楼" width="1600" height="1067" fetchpriority="high"/></div>
      </header>
      <div class="campus-news-section-heading"><div><h2 id="campus-headlines" tabindex="-1">成信要闻</h2><p>从学术交流到工程实践，读一读身边的新进展。</p></div></div>
      <div class="spinner" v-if="!news.length && !newsError">正在读取校园资讯…</div>
      <div class="empty" v-if="newsError">{{ newsError }}<button class="text-button" @click="loadNews">重新加载</button></div>
      <div class="campus-news-grid">
        <article class="campus-news-card" v-for="item in news" :key="item.id">
          <a class="campus-news-link" :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="item.title + '（在新标签页阅读学校官网原文）'">
            <div class="campus-news-image"><img :src="item.image" :alt="item.imageAlt" width="1200" height="800" :loading="item===news[0] || item===news[1] ? 'eager' : 'lazy'"/></div>
            <div class="campus-news-body">
              <time class="campus-news-date" :datetime="item.date"><strong>{{ item.date.slice(8) }}</strong><span>{{ item.date.slice(0,7).replace('-','.') }}</span></time>
              <div class="campus-news-source">成信要闻<span aria-hidden="true"> / </span>{{ item.source }}</div>
              <h2>{{ item.title }}</h2>
              <p>{{ item.summary }}</p>
              <div class="campus-news-bottom"><div class="campus-news-tags"><span v-for="tag in item.tags" :key="tag">#{{ tag }}</span></div><span class="campus-news-read">阅读原文<ui-icon name="diagonal" :size="18"/></span></div>
            </div>
          </a>
        </article>
      </div>
      <footer class="campus-news-footer"><a class="btn ghost" href="https://www.cuit.edu.cn/index/cxyw.htm" target="_blank" rel="noopener noreferrer">更多成信要闻<ui-icon name="diagonal" :size="17"/></a></footer>

      <section class="campus-reading" aria-labelledby="campus-reading">
        <div class="campus-reading-copy">
          <h2 id="campus-reading" tabindex="-1">课本之外，<br/>还有一个阅读的校园。</h2>
          <p>在图书馆找一份资料，在书架上遇见一本好书。把课堂里的好奇，延续到自己的阅读里。</p>
          <div class="campus-resource-list">
            <a href="https://lib.cuit.edu.cn/" target="_blank" rel="noopener noreferrer"><span class="campus-resource-number">01</span><div><h3>图书馆与数字资源</h3><p>馆藏检索、电子资源与图书馆公告</p></div><ui-icon name="diagonal" :size="21"/></a>
            <a href="#/reading"><span class="campus-resource-number">02</span><div><h3>校园选书</h3><p>从课程与学科出发，寻找需要的教材</p></div><ui-icon name="arrow" :size="21"/></a>
            <a href="#/about"><span class="campus-resource-number">03</span><div><h3>阅读与交易指南</h3><p>选书、看成色，让旧教材放心流转</p></div><ui-icon name="arrow" :size="21"/></a>
          </div>
        </div>
        <div class="campus-reading-image"><img src="./assets/campus/library.webp" alt="绿树掩映的成都信息工程大学图书馆" width="1600" height="1067" loading="lazy"/></div>
      </section>

      <section class="campus-circulation" aria-labelledby="campus-circulation">
        <div class="campus-circulation-symbol" aria-hidden="true"><ui-icon name="leaf" :size="42"/></div>
        <div class="campus-circulation-copy"><h2 id="campus-circulation" tabindex="-1">让读完的教材，<br/>走进下一间教室。</h2><p>闲置的教材，可以成为另一位同学的开学准备。<br/>出售或捐赠，让知识在校园里继续流动。</p></div>
        <div class="campus-circulation-actions"><a class="btn" href="#/market">去书籍集市<ui-icon name="arrow" :size="18"/></a><a class="text-link" href="#/activities">参与教材捐赠<ui-icon name="diagonal" :size="17"/></a></div>
      </section>
    </section>

    <template v-else-if="page==='activities'"><section class="activity-hero"><img src="./assets/campus/ginkgo_avenue.webp" alt="校园银杏大道"/><div><span class="eyebrow">PASS IT ON · BOOKLOOP</span><h1>把知识留下，<br/>让故事继续。</h1><p>毕业季教材循环计划</p><span>你的旧教材，也许是另一位同学正需要的起点。</span><button class="btn" @click="openDonation">我想捐赠一本书<ui-icon name="arrow" :size="17"/></button></div></section><div class="activity-intro"><div><span class="eyebrow">EVERY BOOK DESERVES ANOTHER CHAPTER</span><h2>让一本书的价值，<br/>不止于一个学期。</h2></div><p>把不再使用的教材整理出来，通过书循提交捐赠申请。审核通过后，由平台协调分配给需要的同学。每一份心意都有记录，每一次知识接力都有来处。</p></div><div class="activity-steps"><article><span>01</span><ui-icon name="book" :size="30"/><h3>整理你的教材</h3><p>核对书名与版次，保留完整可读的教材，如实说明使用情况。</p></article><article><span>02</span><ui-icon name="heart" :size="30"/><h3>提交捐赠申请</h3><p>在教材目录中选择书籍和数量，提交后等待平台审核。</p></article><article><span>03</span><ui-icon name="hands" :size="30"/><h3>完成知识接力</h3><p>审核后按平台安排完成线下交接，把知识留给下一位同学。</p></article></div><section class="card donation-history" v-if="store.token"><div class="section-heading"><h2>我的捐赠申请</h2><button class="text-button" @click="loadDonations">刷新记录<ui-icon name="arrow" :size="15"/></button></div><div v-if="donationLoading" class="spinner">正在读取记录…</div><div class="empty" v-else-if="!donations.length">第一份知识接力，从你开始。</div><div class="source-row" v-for="donation in donations" :key="donation.id"><ui-icon name="book"/><div class="source-owner"><b>{{ donation.book_title }}</b><span>{{ donation.quantity }} 本 · {{ donation.created_at?.slice(0,10) }}</span></div><span class="tag">{{ donation.status==='pending' ? '等待审核' : donation.status==='approved' ? '审核通过' : donation.status==='rejected' ? '未通过' : donation.status }}</span></div></section></template>

    <template v-else><section class="about-hero"><div><span class="eyebrow">A BOOK SHARED, A STORY CONTINUED</span><img src="./assets/bookloop.svg" width="65" height="65" alt="书循标识"/><h1>书有来处，<br/>循有归途。</h1><p>我们相信，一本书被读过以后，<br/>它的故事才刚刚开始。</p></div><img class="about-campus" src="./assets/campus/school_history_museum.webp" alt="成都信息工程大学校史馆"/></section>
    <section class="about-guides" aria-labelledby="about-guides-title"><header class="section-heading"><h2 id="about-guides-title">阅读与交易指南</h2></header>
      <div class="guide-grid journal-grid"><button type="button" class="guide-card" v-for="(guide,index) in guides" :key="guide.title" @click="openArticle(index)"><div class="guide-image"><img :src="'./assets/campus/'+guide.image+'.webp'" :alt="guide.title" loading="lazy"/><span class="guide-index">0{{ index+1 }}</span></div><div><span>{{ guide.label }}</span><h3>{{ guide.title }}</h3><p>{{ guide.summary }}</p><span class="guide-read">阅读全文<ui-icon name="diagonal" :size="17"/></span></div></button></div>
    </section>
    <section class="about-story" aria-labelledby="about-story-title">
      <div class="about-story-copy">
        <span class="eyebrow">HELLO, WE ARE BOOKLOOP / 关于书循</span>
        <h2 id="about-story-title">在成信大，<br/>让好书<span>继续被读。</span></h2>
        <p class="about-story-lead">把读过的教材，传给下一位需要它的同学。</p>
        <p>书循是面向成都信息工程大学学子的二手教材循环平台。从按课程找书、发布闲置，到预约与校内交接，让一本教材在不同的课桌上继续发挥价值。</p>
        <p>这也是一次关于绿色校园的工程实践。我们希望连接的不只是书籍与读者，还有同学之间的学习经验与校园记忆。</p>
        <a class="btn" href="#/market">去集市，发现下一本好书<ui-icon name="arrow" :size="17"/></a>
        <p class="about-story-note">平台提供信息匹配与预约，书款由双方在线下自行结算。</p>
      </div>
      <div class="about-principles" aria-label="书循的三个理念">
        <article><span class="about-principle-icon"><ui-icon name="leaf" :size="25"/></span><div><h3>循环<span>让知识多走一程</span></h3><p>读完的教材不必闲置，下一位同学的课堂正需要它。</p></div></article>
        <article><span class="about-principle-icon"><ui-icon name="shield" :size="25"/></span><div><h3>信任<span>让每次交接有据可循</span></h3><p>如实描述成色，预约后当面验书，以交易记录与信用评价积累信任。</p></div></article>
        <article><span class="about-principle-icon"><ui-icon name="hands" :size="25"/></span><div><h3>连接<span>让同校书友遇见彼此</span></h3><p>从同一门课程、同一本书出发，把学习经验和阅读的热情一起传下去。</p></div></article>
      </div>
    </section>

    </template>

    <div class="modal-mask" v-if="article" @click.self="article=null"><article class="modal article-modal" role="dialog" aria-modal="true" aria-labelledby="article-title"><button class="icon-button modal-close" aria-label="关闭文章" @click="article=null"><ui-icon name="close"/></button><img :src="'./assets/campus/'+article.image+'.webp'" :alt="article.title"/><span class="eyebrow">书循 · {{ article.label }}</span><h2 id="article-title">{{ article.title }}</h2><p v-for="paragraph in article.paragraphs" :key="paragraph">{{ paragraph }}</p><a class="btn" href="#/market">去集市看看<ui-icon name="arrow" :size="16"/></a></article></div>

    <div class="modal-mask" v-if="donationOpen" @click.self="donationOpen=false"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="donation-title" @submit.prevent="submitDonation"><div class="row"><h2 id="donation-title">让这本书，继续发光</h2><button class="icon-button" type="button" aria-label="关闭捐赠申请" @click="donationOpen=false"><ui-icon name="close"/></button></div><p class="muted">请选择教材目录中的书籍，提交后等待平台审核。</p><label class="field"><span>书名 / 书籍编号</span><span class="search-control"><ui-icon name="search" :size="18"/><input type="search" v-model="donationKeyword" @input="searchDonationBooks" placeholder="输入书名或书籍编号检索" required/></span></label><div class="search-results" v-if="donationBooks.length"><button type="button" v-for="book in donationBooks" :key="book.id" @click="donationBook=book;donationKeyword=book.title;donationBooks=[]">{{ book.title }}<small>{{ book.isbn }}</small></button></div><div class="selected-book-note" v-if="donationBook"><ui-icon name="check" :size="16"/>已选择《{{ donationBook.title }}》</div><label class="field"><span>捐赠数量</span><input type="number" min="1" max="99" step="1" v-model.number="donationQuantity" required/></label><button class="btn full-width" type="submit" :disabled="donationBusy || !donationBook">{{ donationBusy ? '正在提交…' : '提交捐赠申请' }}<ui-icon name="heart" :size="17"/></button><p class="hint">提交申请不代表已完成捐赠，交接安排以审核结果为准。</p></form></div>
  </div>`,
  setup() {
    const page = computed(() => store.route.name);
    const news = ref([]);
    const newsError = ref("");
    function scrollToSection(id) {
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      target.focus({ preventScroll: true });
    }
    async function loadNews() {
      newsError.value = "";
      try {
        const result = await api("/campus/news");
        news.value = result.items;
      } catch {
        try {
          const response = await fetch("./assets/news/seed.json");
          if (!response.ok) throw new Error("新闻读取失败");
          news.value = (await response.json()).items;
        } catch { newsError.value = "暂时无法读取校园资讯，请稍后重试。"; }
      }
    }
    const article = ref(null);
    const donations = ref([]);
    const donationLoading = ref(false);
    const donationOpen = ref(false);
    const donationKeyword = ref("");
    const donationBook = ref(null);
    const donationBooks = ref([]);
    const donationQuantity = ref(1);
    const donationBusy = ref(false);
    let donationTimer;
    let donationSequence = 0;
    function openArticle(index) { article.value = READING_GUIDES[index] || null; }
    function openDonation() {
      if (!store.token) return requestLogin("activities?donate=1");
      donationOpen.value = true;
    }
    async function loadDonations() {
      if (!store.token) return;
      donationLoading.value = true;
      try { donations.value = await api("/admin/donations"); }
      catch (error) { setError(error.message); }
      finally { donationLoading.value = false; }
    }
    function searchDonationBooks() {
      donationBook.value = null;
      clearTimeout(donationTimer);
      const request = ++donationSequence;
      donationTimer = setTimeout(async () => {
        if (!donationKeyword.value.trim()) { donationBooks.value = []; return; }
        try {
          const result = await api("/catalog/books?size=6&keyword=" + encodeURIComponent(donationKeyword.value.trim()));
          if (request === donationSequence) donationBooks.value = result.items;
        } catch (error) { setError(error.message); }
      }, 250);
    }
    async function submitDonation() {
      if (donationBusy.value || !donationBook.value) return;
      if (!Number.isInteger(donationQuantity.value) || donationQuantity.value < 1 || donationQuantity.value > 99) return setError("请输入 1 到 99 之间的整数数量");
      donationBusy.value = true;
      try {
        await api("/admin/donations", { method: "POST", body: { book_id: donationBook.value.id, quantity: donationQuantity.value } });
        donationOpen.value = false;
        donationBook.value = null;
        donationKeyword.value = "";
        donationQuantity.value = 1;
        setNotice("捐赠申请已提交，谢谢你的知识接力！");
        await loadDonations();
      } catch (error) { setError(error.message); }
      finally { donationBusy.value = false; }
    }
    onMounted(() => {
      if (page.value === "news") loadNews();
      if (page.value === "activities") {
        loadDonations();
        if (store.route.params.donate) openDonation();
      }
      if (["about", "news"].includes(page.value) && store.route.params.article !== undefined) openArticle(Number(store.route.params.article));
    });
    onUnmounted(() => { clearTimeout(donationTimer); donationSequence++; });
    return { store, page, news, newsError, loadNews, scrollToSection, guides: READING_GUIDES, article, openArticle, donations, donationLoading, donationOpen, donationKeyword, donationBook, donationBooks, donationQuantity, donationBusy, openDonation, loadDonations, searchDonationBooks, submitDonation };
  },
};
