#!/usr/bin/env node
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = join(ROOT, 'site');
const PUBLIC_DIR = join(ROOT, 'public');
const COPY_MODE = process.env.VERCEL === '1' || process.env.CI === 'true';

const ENTRIES = [
  'themes',
  'made',
  'assets',
  'js',
  'style.css',
  'OG-hallmark.png',
  'apple-touch-icon.png',
  'favicon.ico',
  'favicon.svg',
];

mkdirSync(PUBLIC_DIR, { recursive: true });

for (const name of ENTRIES) {
  const src = join(SITE_DIR, name);
  const dest = join(PUBLIC_DIR, name);
  if (!existsSync(src)) continue;

  try {
    const st = lstatSync(dest);
    if (st.isSymbolicLink() || st.isFile() || st.isDirectory()) {
      rmSync(dest, { recursive: true, force: true });
    }
  } catch {
    // destination does not exist yet
  }

  if (COPY_MODE) {
    cpSync(src, dest, { recursive: true });
  } else {
    const relTarget = relative(PUBLIC_DIR, src);
    symlinkSync(relTarget, dest);
  }
}

// Build public/landing.html from site/index.html (hallmark-designai.vercel.app)
// with Studio navigation + synchronized VI / EN bilingual toggle.
const indexPath = join(SITE_DIR, 'index.html');
if (existsSync(indexPath)) {
  let html = readFileSync(indexPath, 'utf8');

  // 1. Guard inline headline pre-paint script when user already chose Vietnamese ('vi')
  html = html.replace(
    'if(!h||!h.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return;',
    'var savedVi=false;try{savedVi=(/(?:^|; )hm_lang=vi(?:;|$)/.test(document.cookie)||localStorage.getItem("hm_lang")==="vi");}catch(e){}if(savedVi||!h||!h.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return;'
  );

  // 2. Native CSS for Studio pill, VI / EN segmented toggle, and Vietnamese display line-height
  const extraCss = `<style>
    html[lang="vi"] .hl { line-height: 1.08; letter-spacing: -0.022em; }
    html[lang="vi"] h2 { line-height: 1.12; letter-spacing: -0.018em; }
    .nav__right { display: inline-flex; align-items: center; gap: var(--s-2); }
    .studio-pill { background: var(--ink); color: var(--paper); box-shadow: none; padding: 0 var(--s-4); }
    .studio-pill:hover { background: var(--ink-2); color: var(--paper); box-shadow: 0 6px 16px -10px var(--sh-a45); }
    .nav.is-dark .studio-pill { background: var(--on-ink); color: var(--ink); box-shadow: none; }
    .nav.is-dark .studio-pill:hover { background: var(--on-ink-raise); color: var(--ink); }
    .lang-seg { display: inline-flex; align-items: center; padding: 3px; gap: 2px; height: 36px; border-radius: var(--r-pill); background: var(--paper-2); box-shadow: inset 0 0 0 1px var(--line); transition: background var(--dur) var(--ease), box-shadow var(--dur) var(--ease); }
    .lang-pill { display: inline-flex; align-items: center; justify-content: center; height: 30px; padding: 0 10px; border-radius: var(--r-pill); font-size: var(--text-micro); font-weight: 500; color: var(--muted); transition: color var(--dur-fast) var(--ease), background var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease); }
    .lang-pill:hover { color: var(--ink); }
    .lang-pill[aria-pressed="true"] { background: var(--paper); color: var(--ink); box-shadow: var(--shadow-1); }
    .nav.is-dark .lang-seg { background: var(--ink-raise); box-shadow: inset 0 0 0 1px var(--ink-line); }
    .nav.is-dark .lang-pill { color: var(--on-ink-mute); }
    .nav.is-dark .lang-pill:hover { color: var(--on-ink); }
    .nav.is-dark .lang-pill[aria-pressed="true"] { background: var(--ink-raise-2); color: var(--on-ink); box-shadow: none; }
    .hero__for a { color: var(--ink); text-decoration: underline; text-decoration-color: var(--line-2); text-underline-offset: 0.2em; transition: text-decoration-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease); }
    .hero__for a:hover { color: var(--accent); text-decoration-color: var(--accent); }
    @media (max-width: 520px) { .gh__label { display: none; } }
  </style>
</head>`;
  html = html.replace('</head>', extraCss);

  // 3. Add VI / EN toggle + Studio pill next to GitHub button in .nav__in
  html = html.replace(
    /<a class="gh" href="https:\/\/github\.com\/khanhlx6\/hallmark-designai"([\s\S]*?)<\/a>/,
    (ghMatch) => `<div class="nav__right">
        <div class="lang-seg" role="group" aria-label="Language / Ngôn ngữ">
          <button class="lang-pill" type="button" data-lang-btn="vi" aria-pressed="false" title="Tiếng Việt">VI</button>
          <button class="lang-pill" type="button" data-lang-btn="en" aria-pressed="true" title="English">EN</button>
        </div>
        <a class="gh studio-pill" href="/studio" data-i18n-studio>Studio</a>
        ${ghMatch}
      </div>`
  );

  // 4. Add quiet .hero__for browser studio line right below .install
  const installBlockRe = /(<div class="install" data-copy-root>[\s\S]*?<\/div>)/;
  html = html.replace(
    installBlockRe,
    `$1\n        <p class="hero__for" data-i18n-hero-for>Or try it in the browser: <a href="/studio">deal a theme</a>, <a href="/studio?tab=audit">lint a URL</a>, or <a href="/studio?tab=generate">build &amp; save a page</a>.</p>`
  );

  // 5. Add "Use in Studio" button inside the 50-theme dialog controls
  html = html.replace(
    /(<a class="btn btn--line" href="themes\/cobalt\/"[^>]*data-th-dlg-open>[\s\S]*?<\/a>)/,
    `<a class="btn btn--line" href="/studio?tab=generate&amp;theme=cobalt" data-th-dlg-studio>Use in Studio</a>\n              $1`
  );

  // 6. Add Footer Studio links alongside GitHub & Licence
  html = html.replace(
    '<a href="https://github.com/khanhlx6/hallmark-designai">GitHub</a>',
    '<a href="/studio" data-i18n-foot-studio>Web Studio</a>\n        <a href="/dashboard" data-i18n-foot-saved>Saved Pages</a>\n        <a href="https://github.com/khanhlx6/hallmark-designai">GitHub</a>'
  );

  // 7. Inject Studio modal sync + instantaneous VI / EN homepage translator
  const syncAndI18nScript = `<script>
  (function () {
    var openBtn = document.querySelector('[data-th-dlg-open]');
    var studioBtn = document.querySelector('[data-th-dlg-studio]');
    if (openBtn && studioBtn && 'MutationObserver' in window) {
      var sync = function () {
        var m = /themes\\/([^/]+)\\//.exec(openBtn.getAttribute('href') || '');
        if (m) studioBtn.setAttribute('href', '/studio?tab=generate&theme=' + encodeURIComponent(m[1]));
      };
      sync();
      new MutationObserver(sync).observe(openBtn, { attributes: true, attributeFilter: ['href'] });
    }

    var TEXT_MAP = [
      ['.skip', 'Skip to the page', 'Chuyển tới nội dung chính'],
      ['.hero__sub', 'Works in Claude Code, Codex and OpenCode. One line to\\u00a0install.', 'Hoạt động trên Claude Code, Codex và OpenCode. Cài đặt chỉ với một dòng\\u00a0lệnh.'],
      ['[data-fan-deal] span', 'Deal again', 'Rút bộ khác'],
      ['#cmp-title', 'One prompt, two pages', 'Cùng một câu lệnh, hai thế giới'],
      ['#compare .head__sub', 'On the left, Opus 5.5 alone from the prompt. On the right, the same prompt as a Game9K theme\\u00a0page.', 'Bên trái là trang Opus 5.5 tự dựng. Bên phải là cùng yêu cầu đó qua chất liệu của\\u00a0Game9K.'],
      ['[data-pair="0"]', 'Farm records', 'Hồ sơ nông trại'],
      ['[data-pair="1"]', 'Bank reconciliation', 'Đối soát ngân hàng'],
      ['[data-pair="2"]', 'Webhook API', 'Webhook API'],
      ['[data-cmp-note]', 'The issue counts come from Game9K\\u2019s linter. Scroll to read both pages, or drag the line.', 'Số lỗi được chấm trực tiếp bởi trình kiểm định sloplint của Game9K. Cuộn để đọc cả hai trang hoặc kéo thanh chia.'],
      ['#how-title', 'It designs before it\\u00a0codes', 'Thiết kế trước khi viết\\u00a0mã'],
      ['#how .head__sub', 'What happens between your sentence and the\\u00a0page.', 'Điều diễn ra giữa một câu mô tả của bạn và trang web hoàn\\u00a0chỉnh.'],
      ['.how__step:nth-child(1) h3', 'Asks for your material', 'Hỏi đúng tư liệu thật'],
      ['.how__step:nth-child(1) > p', 'Your photos, real numbers, screenshots of your app. It never makes them\\u00a0up.', 'Ảnh chụp thật, con số thật, ảnh màn hình ứng dụng của bạn. Không bao giờ tự bịa số\\u00a0liệu.'],
      ['.how__step:nth-child(2) h3', 'Deals one of 50 themes', 'Rút từ 50 chất liệu'],
      ['.how__step:nth-child(2) > p', 'It picks three that fit your prompt. Say custom and it designs from\\u00a0scratch.', 'Chọn ra ba chất liệu hợp nhất với mô tả, hoặc thiết kế mới hoàn toàn khi bạn yêu\\u00a0cầu.'],
      ['.how__step:nth-child(3) h3', 'Lays out the page from scratch', 'Dựng bố cục riêng cho từng trang'],
      ['.how__step:nth-child(3) > p', 'The sections and their order change on every\\u00a0build.', 'Cấu trúc phân đoạn và nhịp điệu thị giác thay đổi theo từng lần\\u00a0dựng.'],
      ['.how__step:nth-child(4) h3', 'Checks its own work', 'Tự kiểm định thành phẩm'],
      ['.how__step:nth-child(4) > p', 'It lints the page in a real browser, then reviews it with fresh\\u00a0eyes.', 'Chấm điểm trang ngay trên trình duyệt thật rồi rà soát lại bằng đôi mắt khắt\\u00a0khe.'],
      ['#themes-title', 'Fifty themes to start\\u00a0from', 'Năm mươi chất liệu khởi\\u00a0đầu'],
      ['#themes .head__sub', 'Each one is a paper, a set of type, a palette and a way with photographs. The layout is up to the\\u00a0build.', 'Mỗi chất liệu định hình nền giấy, cặp chữ, bảng màu và cách xử lý nhiếp ảnh. Bố cục hoàn toàn tự do theo từng dự\\u00a0án.'],
      ['[data-th-more]', 'Show all 50 themes', 'Xem trọn bộ 50 chất liệu'],
      ['[data-th-dlg-studio]', 'Use in Studio', 'Dùng trong Studio'],
      ['#same-title', 'Same theme, different\\u00a0pages', 'Cùng chất liệu, diện mạo\\u00a0khác'],
      ['#same .head__sub', 'Two prompts in Kiln and two in Midnight. Each build chose its own\\u00a0structure.', 'Hai đề bài trên nền Kiln và hai đề bài trên nền Midnight. Mỗi trang tự chọn cấu trúc riêng.'],
      ['#faq-title', 'Questions', 'Câu hỏi thường gặp'],
      ['#ex-title', 'Made with Game9K', 'Dựng bằng Game9K'],
      ['#examples .head__sub', 'Builds and theme pages, each from a one-line prompt. Drag the wheel to look\\u00a0around.', 'Các trang thực tế khởi tạo từ một câu mô tả ngắn. Kéo vòng xoay để khám\\u00a0phá.'],
      ['.foot__line', 'Free and open source, MIT.', 'Mã nguồn mở miễn phí, giấy phép MIT.'],
      ['[data-i18n-foot-studio]', 'Web Studio', 'Web Studio'],
      ['[data-i18n-foot-saved]', 'Saved Pages', 'Trang đã lưu']
    ];

    var FAQ_VI = [
      ['Có cần khóa API riêng không?', 'Không bắt buộc. Nguồn ảnh được lấy từ thư viện ảnh bản quyền mở tích hợp sẵn; khóa tạo ảnh hoặc mô hình riêng hoàn toàn tùy chọn.'],
      ['Có thể làm lại giao diện cho trang web sẵn có không?', 'Có, khi bạn gọi đích danh: <code>/Game9K redesign ./site</code>. Công cụ giữ nguyên nội dung, liên kết và biểu mẫu của bạn, chỉ thiết kế lại diện mạo.'],
      ['Tôi có thể bỏ qua 50 chất liệu có sẵn không?', 'Được. Hãy yêu cầu thiết kế riêng (custom) và Game9K sẽ xây dựng hệ token mới từ đề bài của bạn nhưng vẫn giữ nguyên kỷ luật kiểm định.'],
      ['Có thể đưa giao diện ứng dụng thật của tôi vào trang không?', 'Có. Chỉ cần cung cấp URL hoặc thư mục mã nguồn, công cụ sẽ tự chạy ứng dụng và chụp màn hình thực tế.'],
      ['Có tuân theo Design System sẵn có của tôi không?', 'Có. Game9K đọc kỹ bộ token và tài liệu <code>design.md</code> của bạn trước khi bắt đầu thiết kế.'],
      ['Nguồn ảnh nhiếp ảnh đến từ đâu?', 'Từ kho ảnh giấy phép mở trên Wikimedia Commons, được ghi nguồn tác giả đầy đủ trên mọi trang sử dụng.'],
      ['Hai người cùng dùng có ra hai trang giống hệt nhau không?', 'Không. Mỗi lần dựng tự chọn hình thái bố cục, phần mở đầu, thanh điều hướng và chân trang riêng.']
    ];
    var FAQ_EN = null;

    var HERO_FOR_HTML = {
      en: 'Or try it in the browser: <a href="/studio">deal a theme</a>, <a href="/studio?tab=audit">lint a URL</a>, or <a href="/studio?tab=generate">build &amp; save a page</a>.',
      vi: 'Hoặc thử trực tiếp trên trình duyệt: <a href="/studio">rút chất liệu</a>, <a href="/studio?tab=audit">chấm điểm URL</a>, hoặc <a href="/studio?tab=generate">dựng &amp; lưu trang</a>.'
    };

    var GENRE_PILLS = [
      ['all', 'All', 'Tất cả', '50'],
      ['editorial', 'Editorial', 'Biên tập', '20'],
      ['modern-minimal', 'Modern minimal', 'Tối giản', '12'],
      ['atmospheric', 'Atmospheric', 'Chiều sâu', '9'],
      ['playful', 'Playful', 'Tươi mới', '9']
    ];

    var currentLang = 'en';

    function getSavedLang() {
      try {
        var m = /(?:^|; )hm_lang=(vi|en)(?:;|$)/.exec(document.cookie);
        if (m) return m[1];
        var ls = localStorage.getItem('hm_lang');
        if (ls === 'vi' || ls === 'en') return ls;
      } catch (e) {}
      return 'en';
    }

    function updateCmpChips(lang) {
      var chipL = document.querySelector('.chip--l');
      var chipR = document.querySelector('.chip--r');
      if (!chipL || !chipR) return;
      var bL = chipL.querySelector('[data-f-bare]');
      var bR = chipR.querySelector('[data-f-hm]');
      if (!bL || !bR) return;
      var nL = parseInt(bL.textContent || '26', 10);
      var nR = parseInt(bR.textContent || '0', 10);
      if (lang === 'vi') {
        chipL.firstChild.nodeValue = 'Chưa dùng ';
        bL.textContent = nL + ' lỗi';
        chipR.firstChild.nodeValue = 'Có Game9K ';
        bR.textContent = nR + ' lỗi';
      } else {
        chipL.firstChild.nodeValue = 'Without ';
        bL.textContent = nL + (nL === 1 ? ' issue' : ' issues');
        chipR.firstChild.nodeValue = 'With Game9K ';
        bR.textContent = nR + (nR === 1 ? ' issue' : ' issues');
      }
    }

    function applyLang(lang, persist) {
      currentLang = lang === 'vi' ? 'vi' : 'en';
      document.documentElement.lang = currentLang;

      if (persist) {
        document.cookie = 'hm_lang=' + currentLang + '; path=/; max-age=31536000; SameSite=Lax';
        try { localStorage.setItem('hm_lang', currentLang); } catch (e) {}
      }

      document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-lang-btn') === currentLang ? 'true' : 'false');
      });

      // Headline
      var hl = document.querySelector('#hero-title');
      if (hl) {
        if (currentLang === 'vi') {
          hl.classList.remove('is-a', 'is-run');
          hl.querySelectorAll('.hl__a, .hl__ghost').forEach(function (g) { g.remove(); });
          hl.setAttribute('aria-label', 'Gu thẩm mỹ thiết kế chấm dứt AI slop.');
          hl.innerHTML = '<span class="hl__w hl__the">Gu</span> <span class="hl__w">thẩm</span> <span class="hl__w">mỹ</span> <span class="hl__w">thiết</span> <span class="hl__w">kế</span> <span class="hl__w">chấm</span> <span class="hl__w">dứt</span> <span class="hl__w">AI&nbsp;slop.</span>';
        } else if (!hl.classList.contains('is-a') && !hl.classList.contains('is-run')) {
          hl.setAttribute('aria-label', 'The design skill that ends AI slop.');
          hl.innerHTML = '<span class="hl__w hl__the">The</span> <span class="hl__w">design</span> <span class="hl__w">skill</span> <span class="hl__w">that</span> <span class="hl__w">ends</span> <span class="hl__w">AI&nbsp;slop.</span>';
        }
      }

      // Hero browser link line
      var heroFor = document.querySelector('[data-i18n-hero-for]');
      if (heroFor) heroFor.innerHTML = HERO_FOR_HTML[currentLang];

      // Text map
      TEXT_MAP.forEach(function (row) {
        var el = document.querySelector(row[0]);
        if (el) el.textContent = currentLang === 'vi' ? row[2] : row[1];
      });

      // Open the page button in modal (preserve SVG arrow)
      if (openBtn && openBtn.firstChild && openBtn.firstChild.nodeType === 3) {
        openBtn.firstChild.nodeValue = currentLang === 'vi' ? 'Mở toàn trang ' : 'Open the page ';
      }

      // Genre filter pills
      GENRE_PILLS.forEach(function (g) {
        var pill = document.querySelector('[data-th-filter] [data-genre="' + g[0] + '"]');
        if (pill) {
          pill.innerHTML = (currentLang === 'vi' ? g[2] : g[1]) + ' <span class="pill__n">' + g[3] + '</span>';
        }
      });

      // FAQ items
      var details = document.querySelectorAll('#faq .faq__list details');
      if (!FAQ_EN && details.length === FAQ_VI.length) {
        FAQ_EN = Array.from(details).map(function (d) {
          var sum = d.querySelector('summary');
          var p = d.querySelector('p');
          var qText = sum && sum.firstChild ? sum.firstChild.nodeValue : '';
          return [qText, p ? p.innerHTML : ''];
        });
      }
      var faqSrc = currentLang === 'vi' ? FAQ_VI : FAQ_EN;
      if (faqSrc) {
        details.forEach(function (d, idx) {
          if (!faqSrc[idx]) return;
          var sum = d.querySelector('summary');
          var p = d.querySelector('p');
          if (sum && sum.firstChild) sum.firstChild.nodeValue = faqSrc[idx][0];
          if (p) p.innerHTML = faqSrc[idx][1];
        });
      }

      updateCmpChips(currentLang);
    }

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLang(btn.getAttribute('data-lang-btn'), true);
      });
    });

    // Re-localize comparison issue chips when user clicks a comparison tab
    var cmpTabs = document.querySelector('[data-cmp-tabs]');
    if (cmpTabs) {
      cmpTabs.addEventListener('click', function () {
        setTimeout(function () {
          if (currentLang === 'vi') updateCmpChips('vi');
        }, 20);
      });
    }

    var initLang = getSavedLang();
    if (initLang === 'vi') {
      applyLang('vi', false);
    }
  })();
  </script>
</body>`;
  html = html.replace('</body>', syncAndI18nScript);

  writeFileSync(join(PUBLIC_DIR, 'landing.html'), html, 'utf8');
}

console.log(`[sync-public] Prepared public/ from site/ (${COPY_MODE ? 'copy' : 'symlink'} mode)`);
