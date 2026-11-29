/* ---------------- 组件：登录 ---------------- */
const LoginView = {
  template: `
  <div class="container auth-page">
    <section class="auth-story" aria-label="书循校园书房">
      <img class="auth-campus-photo" src="./assets/campus/library.webp" alt="校园图书馆" fetchpriority="high"/>
      <div class="auth-story-copy"><span class="auth-story-rule" aria-hidden="true"></span><h2>再翻开，<br/>又是新的故事。</h2><p>你需要的知识，也许就藏在<br/>另一位同学翻过的书页里。</p></div>
    </section>
    <section class="card auth-card" aria-labelledby="auth-title">
      <header class="auth-card-heading"><img src="./assets/bookloop.svg" width="40" height="40" alt=""/><h1 id="auth-title">欢迎来到书循<span>。</span></h1></header>
      <div class="auth-tabs" role="tablist" aria-label="登录或注册" :style="{'--auth-tab-index': modes.findIndex(mode=>mode.id===tab)}">
        <span class="auth-tab-indicator" aria-hidden="true"></span>
        <button v-for="mode in modes" :key="mode.id" type="button" role="tab" :id="'auth-tab-'+mode.id" :aria-controls="'auth-panel-'+mode.id" :aria-selected="tab===mode.id" :tabindex="tab===mode.id ? 0 : -1" :class="{active:tab===mode.id}" @click="chooseTab(mode.id)" @keydown="onTabKey($event)">{{ mode.label }}</button>
      </div>

      <div class="auth-form-stage">
        <form v-show="tab==='pwd'" id="auth-panel-pwd" class="auth-form" role="tabpanel" aria-labelledby="auth-tab-pwd" :aria-busy="busy" @submit.prevent="loginPwd">
          <div class="auth-fields">
            <div class="auth-field"><label for="login-student">学号 / 工号</label><input id="login-student" name="username" autocomplete="username" v-model="form.student_no" placeholder="请输入学号或工号" required/></div>
            <div class="auth-field"><label for="login-password">密码</label><div class="auth-password"><input id="login-password" name="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" v-model="form.password" placeholder="请输入密码" required/><button type="button" :aria-pressed="showPassword" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword=!showPassword">{{ showPassword ? '隐藏' : '显示' }}</button></div></div>
            <div class="auth-agreement"><label><input type="checkbox" v-model="agree"/>我已阅读并同意</label><a href="./user-agreement.html" target="_blank" rel="noopener">《用户协议》</a></div>
          </div>
          <div class="auth-form-bottom"><p class="auth-feedback" role="alert">{{ tab==='pwd' ? authError : '' }}</p><button type="submit" class="btn auth-submit" :disabled="busy"><span>{{ busy ? '正在登录…' : '登录书循' }}</span></button></div>
        </form>

        <form v-show="tab==='code'" id="auth-panel-code" class="auth-form" role="tabpanel" aria-labelledby="auth-tab-code" :aria-busy="busy" @submit.prevent="loginCode">
          <div class="auth-fields">
            <div class="auth-field"><label for="login-phone">手机号</label><input id="login-phone" type="tel" autocomplete="tel" v-model="form.phone" placeholder="请输入手机号" required/></div>
            <div class="auth-field"><label for="login-code">验证码</label><div class="auth-code-row"><input id="login-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" v-model="form.code" placeholder="6 位验证码" required/><button type="button" :disabled="codeCd>0 || sendingCode" @click="sendCode">{{ sendingCode ? '发送中…' : codeCd>0 ? codeCd+'s 后重发' : '获取验证码' }}</button></div><p class="auth-field-hint">演示环境验证码：888888</p></div>
          </div>
          <div class="auth-form-bottom"><p class="auth-feedback" role="alert">{{ tab==='code' ? authError : '' }}</p><button type="submit" class="btn auth-submit" :disabled="busy"><span>{{ busy ? '正在登录…' : '登录书循' }}</span></button></div>
        </form>

        <form v-show="tab==='reg'" id="auth-panel-reg" class="auth-form" role="tabpanel" aria-labelledby="auth-tab-reg" :aria-busy="busy" @submit.prevent="register">
          <div class="auth-fields auth-register-fields">
            <div class="auth-field"><label for="register-student">学号</label><input id="register-student" autocomplete="username" v-model="reg.student_no" placeholder="你的学号" required/></div>
            <div class="auth-field"><label for="register-name">姓名</label><input id="register-name" autocomplete="name" v-model="reg.name" placeholder="你的姓名" required/></div>
            <div class="auth-field"><label for="register-phone">手机号</label><input id="register-phone" type="tel" autocomplete="tel" v-model="reg.phone" placeholder="你的手机号" required/></div>
            <div class="auth-field"><label for="register-college">学院</label><input id="register-college" v-model="reg.college" placeholder="如：计算机学院"/></div>
            <div class="auth-field auth-field-wide"><label for="register-password">设置密码</label><div class="auth-password"><input id="register-password" :type="showRegisterPassword ? 'text' : 'password'" autocomplete="new-password" v-model="reg.password" placeholder="设置你的登录密码" required/><button type="button" :aria-pressed="showRegisterPassword" :aria-label="showRegisterPassword ? '隐藏密码' : '显示密码'" @click="showRegisterPassword=!showRegisterPassword">{{ showRegisterPassword ? '隐藏' : '显示' }}</button></div></div>
          </div>
          <div class="auth-form-bottom"><p class="auth-feedback" role="alert">{{ tab==='reg' ? authError : '' }}</p><button type="submit" class="btn auth-submit" :disabled="busy"><span>{{ busy ? '正在创建账号…' : '创建账号' }}</span></button></div>
        </form>
      </div>

      <div class="auth-card-footer"><span><ui-icon name="cap" :size="16"/>校园账号</span><details class="auth-demo"><summary>课程演示账号<ui-icon name="chevron" :size="13"/></summary><div class="auth-demo-list"><p><b>学生</b><span>20230001 / campus@2026</span></p><p><b>平台管理员</b><span>admin / admin@2026</span></p></div></details></div>
    </section>
  </div>`,
  setup() {
    const tab = ref("pwd");
    const modes = [{id:"pwd",label:"学号密码"},{id:"code",label:"手机验证码"},{id:"reg",label:"注册账号"}];
    const busy = ref(false);
    const sendingCode = ref(false);
    const authError = ref("");
    const showPassword = ref(false);
    const showRegisterPassword = ref(false);
    const agree = ref(false);
    const codeCd = ref(0);
    let codeTimer = null;
    const form = reactive({ student_no: "20230001", password: "", phone: "", code: "" });
    const reg = reactive({ student_no: "", name: "", phone: "", college: "", password: "", role: "student" });

    function chooseTab(id) {
      if (busy.value) return;
      tab.value = id;
      authError.value = "";
    }
    function onTabKey(event) {
      const index = modes.findIndex(mode => mode.id === tab.value);
      let target;
      if (event.key === "ArrowRight") target = (index + 1) % modes.length;
      else if (event.key === "ArrowLeft") target = (index + modes.length - 1) % modes.length;
      else if (event.key === "Home") target = 0;
      else if (event.key === "End") target = modes.length - 1;
      else return;
      event.preventDefault();
      if (busy.value) return;
      chooseTab(modes[target].id);
      event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[target].focus();
    }
    async function submitAuth(action) {
      if (busy.value) return;
      busy.value = true;
      authError.value = "";
      try { await action(); }
      catch (error) { authError.value = error.message || "暂时无法完成操作，请稍后重试"; }
      finally { busy.value = false; }
    }

    async function afterLogin(data) {
      store.token = data.access_token;
      localStorage.setItem("cbc_token", data.access_token);
      store.user = data.user;
      setNotice("欢迎回来，" + data.user.nickname);
      const destination = sessionStorage.getItem("bookloop_return");
      sessionStorage.removeItem("bookloop_return");
      go(destination && !destination.startsWith("login") ? destination : "home");
    }
    async function loginPwd() {
      if (!agree.value) { authError.value = "请先阅读并同意《用户协议》"; return; }
      await submitAuth(async () => afterLogin(await api("/auth/login", { method: "POST", body: { student_no: form.student_no, password: form.password } })));
    }
    async function loginCode() {
      await submitAuth(async () => afterLogin(await api("/auth/login", { method: "POST", body: { phone: form.phone, code: form.code } })));
    }
    async function sendCode() {
      if (codeCd.value > 0 || sendingCode.value) return;
      if (!form.phone.trim()) { authError.value = "请先填写手机号"; return; }
      sendingCode.value = true;
      authError.value = "";
      try {
        await api("/auth/send-code?phone=" + form.phone, { method: "POST" });
        setNotice("验证码已发送（演示：888888）");
        codeCd.value = 60;
        codeTimer = setInterval(() => {
          codeCd.value -= 1;
          if (codeCd.value <= 0) { clearInterval(codeTimer); codeTimer = null; }
        }, 1000);
      } catch (e) { authError.value = e.message; }
      finally { sendingCode.value = false; }
    }
    onUnmounted(() => { if (codeTimer) clearInterval(codeTimer); });
    async function register() {
      await submitAuth(async () => {
        await api("/auth/register", { method: "POST", body: reg });
        setNotice("注册成功，请登录");
        tab.value = "pwd";
        form.student_no = reg.student_no;
      });
    }
    return { tab, modes, busy, sendingCode, authError, showPassword, showRegisterPassword, chooseTab, onTabKey,
             agree, codeCd, form, reg, loginPwd, loginCode, sendCode, register };
  },
};
