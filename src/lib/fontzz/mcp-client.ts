export type FontzzGroup = 'sans' | 'serif' | 'display' | 'mono';

export interface FontzzViCopy {
  style: string;
  headline: string;
  description: string;
}

export interface FontzzFamilyRecord {
  slug: string;
  name: string;
  group: FontzzGroup;
  style: string;
  description: string;
  sample: string;
  suggestedHeadline: string;
  accent: string;
  accentDark: string;
  glyphCount: number;
  axes: string[];
  weights: number[];
  fontUrl: string;
  downloadUrl: string;
  fallback: string;
  css: string;
  vi: FontzzViCopy;
}

export const THEME_SITE_URL = 'https://game9k-theme.vercel.app';
export const FONTZZ_SITE_URL = 'https://game9k-fontzz.vercel.app';
export const FONTZZ_MCP_URL = 'https://game9k-fontzz.vercel.app/mcp';
export const FONTZZ_ASSET_VERSION = '3';
export const FONTZZ_GLYPH_COUNT = 386;
export const FONTZZ_AXES = ['wght 100-900', 'ital 0-1', 'opsz 8-72'] as const;
export const FONTZZ_ALL_ZIP_URL = `${FONTZZ_SITE_URL}/downloads/fontzz-all.zip?v=${FONTZZ_ASSET_VERSION}`;
export const FONTZZ_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
export const SITE_FONT_COOKIE = 'g9k_font';

export function normalizeFontzzMcpUrl(raw?: string | null): string {
  const base = (raw || FONTZZ_MCP_URL).trim();
  if (!base) return FONTZZ_MCP_URL;
  return base.replace(/\/mcp\/?$/i, '/mcp');
}

export function withFontzzAssetVersion(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  if (rawUrl.includes('?')) return rawUrl;
  return `${rawUrl}?v=${FONTZZ_ASSET_VERSION}`;
}

/**
 * Generates dual @font-face declarations (normal + italic) for the 3-axis
 * [wght, ital, opsz] variable WOFF2 font plus optical sizing support.
 */
export function buildDualFontFaceCss(name: string, fontUrl: string): string {
  const safeName = name.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const versionedUrl = withFontzzAssetVersion(fontUrl);
  return [
    '@font-face {',
    `  font-family: "${safeName}";`,
    `  src: url("${versionedUrl}") format("woff2");`,
    '  font-weight: 100 900;',
    '  font-style: normal;',
    '  font-display: swap;',
    '}',
    '@font-face {',
    `  font-family: "${safeName}";`,
    `  src: url("${versionedUrl}") format("woff2");`,
    '  font-weight: 100 900;',
    '  font-style: italic;',
    '  font-display: swap;',
    '}',
  ].join('\n');
}

const VI_COPY_MAP: Record<string, FontzzViCopy> = {
  halden: {
    style: 'Sans neo-grotesque',
    headline: 'Phần mềm dễ hiểu ngay từ đầu',
    description:
      'Kiểu chữ không chân trung tính, nét sít, phù hợp với giao diện, bảng điều khiển và nội dung sản phẩm.',
  },
  rondel: {
    style: 'Hình học',
    headline: 'Đo hai lần, ra mắt một lần',
    description:
      'Đường tròn chuẩn, đỉnh nét sắc và chiều cao chữ thường nhỏ; nét vươn cao tạo nên vẻ cân bằng.',
  },
  tessera: {
    style: 'Sans vuông',
    headline: 'Hạ tầng cho đội ngũ luôn ra mắt sản phẩm',
    description:
      'Đường cong vuông vức và chiều cao chữ thường lớn, tạo cảm giác kỹ thuật, hiện đại và rõ nét.',
  },
  alder: {
    style: 'Nhân văn',
    headline: 'Những câu chuyện đáng đọc chậm giữa chiều mưa ước mơ',
    description:
      'Đầu nét gợi nét bút, độ tương phản nhẹ và hình dáng thoáng, nay hỗ trợ trọn vẹn tiếng Việt có dấu (ơ, ư, đ) để đọc dài ở mọi cỡ chữ.',
  },
  mallow: {
    style: 'Bo tròn',
    headline: 'Ngân hàng thân thiện như lời chào',
    description:
      'Đầu nét tròn, chữ a một tầng và chữ l có đuôi: thân thiện, rộng rãi mà không quá ngộ nghĩnh.',
  },
  strata: {
    style: 'Sans cô đọng',
    headline: 'Mọi chỉ số trong một ánh nhìn',
    description:
      'Dáng chữ cao và hẹp, dành cho bảng điều khiển dày đặc, bảng dữ liệu và tiêu đề cần tiết kiệm chỗ.',
  },
  plaza: {
    style: 'Sans mở rộng',
    headline: 'Ý tưởng lớn cần không gian rộng',
    description:
      'Dáng chữ rộng, vững vàng cho logo, tiêu đề lớn và những nơi cần tạo cảm giác phóng khoáng.',
  },
  vesper: {
    style: 'Sans tương phản',
    headline: 'Chi tiết tạo nên thiết kế',
    description:
      'Nét dọc đậm đối lập nét ngang mảnh, tạo vẻ biên tập tinh tế mà không cần chân chữ.',
  },
  ledger: {
    style: 'Serif chân vuông',
    headline: 'Tài liệu mọi người muốn đọc hết',
    description:
      'Chân vuông chắc chắn và sắc độ đều, phù hợp với tài liệu, báo cáo và nội dung sản phẩm.',
  },
  folio: {
    style: 'Serif văn bản',
    headline: 'Bài viết dài, trình bày tinh tế',
    description:
      'Chân chữ nối mềm và độ tương phản dịu cho bài luận, nội dung dài và trang biên tập.',
  },
  opaline: {
    style: 'Didone',
    headline: 'Bộ sưu tập mùa thu',
    description:
      'Chân tóc mảnh, đầu nét tròn và tương phản mạnh cho tiêu đề tạp chí, thời trang và thương hiệu cao cấp.',
  },
  signal: {
    style: 'Đơn cách',
    headline: 'npm run build && deploy',
    description:
      'Sans đơn cách gọn gàng cho mã nguồn, cửa sổ dòng lệnh và bảng biểu; các chữ i, l, r có chân dễ phân biệt.',
  },
  tally: {
    style: 'Đơn cách chân vuông',
    headline: 'Hóa đơn 0042, đã thanh toán đủ',
    description:
      'Nét ấm áp như máy đánh chữ cùng khoảng cách hiện đại, hợp với chú thích mã, ghi chú, hóa đơn và nhật ký.',
  },
  topsy: {
    style: 'Tương phản đảo',
    headline: 'Buổi jam cuối tuần',
    description:
      'Nét ngang dày, nét dọc mảnh: tương phản đảo chiều dành cho áp phích và những thiết kế vui nhộn.',
  },
  tempo: {
    style: 'Sans nghiêng',
    headline: 'Ngày đua bắt đầu ngay',
    description:
      'Sans nghiêng về phía trước với đầu nét như vết cắt bút, đem lại cảm giác tốc độ cho thể thao và sản phẩm mới.',
  },
  pebble: {
    style: 'Vuông bo mềm',
    headline: 'Nâng cấp mỗi buổi sáng',
    description:
      'Hình vuông bo tròn, đầu nét mềm và chữ a một tầng, thân thiện với ứng dụng, trò chơi và bảng điều khiển.',
  },
  orbit: {
    style: 'Vuông mở rộng',
    headline: 'Còn 10 giây đến giờ phóng',
    description:
      'Hình khối vuông rộng với cảm giác kỹ thuật hàng không, phù hợp thương hiệu, thông số và con số lớn.',
  },
  cleft: {
    style: 'Serif chân nêm',
    headline: 'Lô nhỏ, bền bỉ theo năm tháng',
    description:
      'Chân chữ hình nêm như được đục khắc, tạo giọng điệu tự tin cho tiêu đề, nhãn và bao bì.',
  },
  beacon: {
    style: 'Sans dễ đọc',
    headline: 'Thiết kế cho mọi độc giả',
    description:
      'Khoảng cách rộng, chữ l có đuôi và chữ I có chân để tránh nhầm lẫn. Sinh ra để dễ đọc.',
  },
  brioche: {
    style: 'Serif mềm',
    headline: 'Buổi sáng ngon lành, nướng mỗi ngày',
    description:
      'Chân chữ tròn đầy và đầu nét mềm cho quán cà phê, sách thiếu nhi và thương hiệu ấm áp.',
  },
  diode: {
    style: 'Ma trận điểm',
    headline: 'Mời lên máy bay tại cổng 12',
    description:
      'Mỗi chữ được lấy mẫu trên lưới: chấm LED ở độ mảnh, điểm ảnh sắc ở độ thường và mảng đặc ở độ đậm.',
  },
  aurelia: {
    style: 'Sans loe',
    headline: 'Một buổi tối ở phòng tranh',
    description:
      'Nét chữ nở nhẹ ở đầu, gợi vẻ thanh lịch của đá chạm khắc mà không cần chân chữ.',
  },
  marquee: {
    style: 'Art Deco',
    headline: 'Dạ tiệc khai trương',
    description:
      'Nét ngang cao, đường tròn hoàn hảo và chữ thường thấp, gợi bảng hiệu nhà hát thập niên 1920.',
  },
  anvil: {
    style: 'Serif chân vuông hình học',
    headline: 'Công cụ cho người làm nghề',
    description:
      'Đường tròn và chân vuông nặng, vững như biển hiệu xưởng nhưng vẫn thân thiện ở mọi cỡ chữ.',
  },
  gravure: {
    style: 'Gothic khắc',
    headline: 'Dịch vụ khách hàng riêng',
    description:
      'Chữ rộng, điềm tĩnh với nét nhô mảnh như danh thiếp trang trọng hoặc tờ tiền.',
  },
  frontier: {
    style: 'Clarendon cô đọng',
    headline: 'Chuyến xe ngựa cuối về miền Tây',
    description:
      'Chân vuông cao, nối mềm và đầu tròn; dáng chữ áp phích miền viễn Tây được làm mới.',
  },
  quill: {
    style: 'Bán serif',
    headline: 'Ghi chú từ bàn viết',
    description:
      'Sans nhân văn với chân nhỏ như nét bút chỉ ở phía trên, ấm áp mà vẫn dễ đọc.',
  },
  rewind: {
    style: 'Cô đọng bo tròn',
    headline: 'Băng mixtape, tập hai',
    description:
      'Dáng hẹp, đầu nét tròn và chắc ở độ đậm cao, mang năng lượng thập niên 1980 cho âm nhạc, trò chơi và đồ lưu niệm.',
  },
  spire: {
    style: 'Siêu cô đọng',
    headline: 'Tỉ số chung cuộc: 104 - 98',
    description:
      'Dáng chữ cực hẹp và cao cho áp phích, tỉ số thể thao và tiêu đề cần vừa khít.',
  },
  vector: {
    style: 'Vuông góc cạnh',
    headline: 'Hệ thống trực tuyến, 120 fps',
    description:
      'Hình vuông cô đọng, đầu nét cắt góc 45 độ cho công nghệ, trò chơi và phần cứng.',
  },
  vellum: {
    style: 'Serif cổ điển',
    headline: 'Những câu chuyện trường tồn',
    description:
      'Chiều cao chữ thường nhỏ, tương phản thấp và chân chữ dài, ấm áp như trang sách cho những bài đọc dài.',
  },
  lustre: {
    style: 'Didone cô đọng',
    headline: 'Bộ sưu tập mùa đông',
    description:
      'Cao, hẹp và tương phản mạnh: dáng Didone thời trang với chân tóc mảnh cho tiêu đề và áp phích.',
  },
  hearth: {
    style: 'Serif rộng ấm',
    headline: 'Buổi sáng chậm rãi, cà phê ngon',
    description:
      'Dáng rộng, chắc, chữ thường lớn và chân nối ngắn, ấm áp cho nội dung biên tập và thương hiệu.',
  },
  cove: {
    style: 'Hình học bo tròn',
    headline: 'Rẽ qua góc phố, bước vào ánh sáng',
    description:
      'Đường tròn hoàn hảo, nét bo tròn và chữ a một tầng: hình học mềm mại, điềm tĩnh ở mọi cỡ chữ.',
  },
  fathom: {
    style: 'Đơn cách hình học',
    headline: 'git push origin main',
    description:
      'Đơn cách hình học vuông vức với chữ a một tầng và dấu chấm vuông, vững vàng cho mã nguồn và nhật ký.',
  },
  meridian: {
    style: 'Serif chuyển tiếp',
    headline: 'Mười hai năm bền bỉ',
    description:
      'Serif chuyển tiếp ổn định, sắc độ đều và chiều cao chữ thường lớn, hợp với tài liệu và nội dung dài.',
  },
};

function makeSeed(
  slug: string,
  name: string,
  group: FontzzGroup,
  style: string,
  description: string,
  sample: string,
  suggestedHeadline: string,
  accent: string,
  accentDark: string
): FontzzFamilyRecord {
  const fallback =
    group === 'mono'
      ? 'ui-monospace, monospace'
      : group === 'serif'
        ? 'ui-serif, serif'
        : 'system-ui, sans-serif';
  const fontUrl = withFontzzAssetVersion(`/fonts/${slug}.woff2`);
  const downloadUrl = withFontzzAssetVersion(
    `${FONTZZ_SITE_URL}/downloads/${encodeURIComponent(name)}.zip`
  );
  const css = buildDualFontFaceCss(name, fontUrl);

  const vi = VI_COPY_MAP[slug] ?? {
    style,
    headline: suggestedHeadline,
    description,
  };

  return {
    slug,
    name,
    group,
    style,
    description,
    sample,
    suggestedHeadline,
    accent,
    accentDark,
    glyphCount: FONTZZ_GLYPH_COUNT,
    axes: [...FONTZZ_AXES],
    weights: [...FONTZZ_WEIGHTS],
    fontUrl,
    downloadUrl,
    fallback,
    css,
    vi,
  };
}

export const FONTZZ_SEED_CATALOG: FontzzFamilyRecord[] = [
  // Sans (12)
  makeSeed('halden', 'Halden', 'sans', 'Neo-grotesque', 'A neutral, tightly spaced workhorse for interfaces, dashboards and product copy.', 'Clarity is a quiet kind of confidence.', 'Software that explains itself', '#E5482B', '#FF6A4D'),
  makeSeed('rondel', 'Rondel', 'sans', 'Geometric', 'True circles, sharp apexes and a small x-height, with tall ascenders that give it poise.', 'Round numbers, sharp ideas.', 'Measured twice, launched once', '#2F5BEA', '#6E8EFF'),
  makeSeed('tessera', 'Tessera', 'sans', 'Squared grotesque', 'Squared curves and a big x-height that feel engineered, technical and unmistakably modern.', 'Built square, designed to move.', 'Infrastructure for teams that ship', '#16946A', '#3FCB97'),
  makeSeed('alder', 'Alder', 'sans', 'Humanist', 'Pen-angled cuts, gentle contrast and narrow, open forms that read warmly at any size.', 'Warm letters for honest words.', 'Stories worth reading slowly', '#B9801A', '#E2AE4C'),
  makeSeed('mallow', 'Mallow', 'sans', 'Rounded', 'Round ends, a single-story a and a tailed l: friendly and generous without being cute.', 'Soft edges, clear intentions.', 'Banking that feels like a hello', '#D2427F', '#FF77AD'),
  makeSeed('strata', 'Strata', 'sans', 'Condensed grotesque', 'Narrow and tall, built for dense dashboards, data tables and headlines that need to fit.', 'More data, same width.', 'Every metric at a glance', '#0E7C86', '#34C3CF'),
  makeSeed('plaza', 'Plaza', 'sans', 'Extended grotesque', 'Wide, planted letterforms for brand marks, hero type and anything that should feel big.', 'Wide open spaces.', 'Big ideas need room', '#5B45E0', '#9C8CFF'),
  makeSeed('tempo', 'Tempo', 'sans', 'Slanted grotesque', 'A forward-leaning sans with pen-cut ends that adds speed to sport, motion and launches.', 'Faster than yesterday.', 'Race day starts now', '#DC2626', '#FF6B6B'),
  makeSeed('pebble', 'Pebble', 'sans', 'Soft square', 'Rounded squares, round ends and a single-story a, friendly for apps, games and dashboards.', 'Smooth, round, ready.', 'Level up your mornings', '#CA8A04', '#FACC15'),
  makeSeed('beacon', 'Beacon', 'sans', 'Legible sans', 'Generous spacing, a tailed l and a serifed I so nothing gets confused. Made for reading.', 'Ill, 1ll and lIl stay clear.', 'Built for every reader', '#15803D', '#4ADE80'),
  makeSeed('aurelia', 'Aurelia', 'sans', 'Flared sans', 'Stems that swell gently at their ends, carved-stone elegance without a single serif.', 'Quietly carved in stone.', 'An evening at the gallery', '#9D174D', '#F9A8D4'),
  makeSeed('cove', 'Cove', 'sans', 'Rounded geometric', 'Perfect circles and round-ended strokes with a single-storey a: a soft geometric that stays calm at any size.', 'Round the corner, into the light.', 'A softer way to get there', '#18A5A0', '#5FD8D2'),

  // Serif (12)
  makeSeed('ledger', 'Ledger', 'serif', 'Slab serif', 'Sturdy square serifs and an even texture for documentation, reports and product writing.', 'Facts, firmly set.', 'Docs people actually finish', '#4D7C0F', '#9BD43B'),
  makeSeed('folio', 'Folio', 'serif', 'Text serif', 'Bracketed serifs and calm contrast for essays, long reads and editorial pages.', 'Every word, well placed.', 'Long reads, beautifully set', '#9A3412', '#F59E6B'),
  makeSeed('opaline', 'Opaline', 'serif', 'Didone', 'Hairline serifs, ball terminals and fierce contrast for mastheads, fashion and luxury.', 'Elegance is refusal.', 'The autumn collection', '#1E3A8A', '#93B4FF'),
  makeSeed('cleft', 'Cleft', 'serif', 'Wedge serif', 'Triangular wedge serifs with a carved, confident voice for headlines, labels and packaging.', 'Carved with care.', 'Small batch, built to last', '#7C2D12', '#E8A27C'),
  makeSeed('brioche', 'Brioche', 'serif', 'Soft serif', "Pillowy rounded serifs and soft ends for cafes, children's books and warm brands.", 'Fresh out of the oven.', 'Good mornings, baked daily', '#B45309', '#F2B66D'),
  makeSeed('anvil', 'Anvil', 'serif', 'Geometric slab', 'Circles and heavy square slabs, sturdy as a workshop sign and friendly at any size.', 'Built to take a beating.', 'Tools for serious makers', '#44403C', '#D6D3D1'),
  makeSeed('frontier', 'Frontier', 'serif', 'Condensed Clarendon', 'Tall bracketed slabs with ball ends, a poster face from the frontier made modern.', 'Wanted: one good headline.', 'The last stagecoach west', '#991B1B', '#FCA5A5'),
  makeSeed('quill', 'Quill', 'serif', 'Semi-serif', 'A humanist sans with pen-like entry serifs on top only, warm without slowing the eye.', 'Half serif, all character.', 'Notes from the writing desk', '#4338CA', '#A5B4FC'),
  makeSeed('vellum', 'Vellum', 'serif', 'Old-style serif', 'Small x-height, low contrast and long bracketed serifs: a warm book face with pen-cut terminals, made for long reads.', 'Old books had it right all along.', 'Stories set to last', '#16554C', '#6FC4B6'),
  makeSeed('lustre', 'Lustre', 'serif', 'Condensed didone', 'Tall, narrow and high-contrast: a fashion didone with hairline serifs and ball terminals for mastheads and posters.', 'Elegance, narrowed down.', 'The winter collection', '#5B2447', '#CF8BB0'),
  makeSeed('hearth', 'Hearth', 'serif', 'Wide warm serif', 'Wide and sturdy with a big x-height and short bracketed serifs, a warm companion for editorial and brand work.', 'Come sit by the fire.', 'Slow mornings, good coffee', '#7A4A24', '#D8A878'),
  makeSeed('meridian', 'Meridian', 'serif', 'Transitional serif', 'A steady transitional serif with an even color and a large x-height, at home in documents, dashboards and long reads.', 'The work speaks for itself.', 'Twelve years of steady work', '#18527A', '#7FB4D4'),

  // Display (9)
  makeSeed('vesper', 'Vesper', 'display', 'Contrast sans', 'Heavy verticals against fine horizontals: editorial polish without a single serif.', 'Quiet details, loud clarity.', 'The details are the design', '#8E3B8A', '#D884D4'),
  makeSeed('topsy', 'Topsy', 'display', 'Reverse contrast', 'Thick horizontals and thin verticals: contrast turned upside down for posters and play.', 'Turn it upside down.', 'Weekend jam session', '#C026D3', '#E879F9'),
  makeSeed('orbit', 'Orbit', 'display', 'Extended square', 'Wide squared forms with a technical, aerospace feel for brands, specs and big numbers.', 'Launch window open.', 'T minus 10 seconds', '#475569', '#CBD5E1'),
  makeSeed('diode', 'Diode', 'display', 'Dot matrix', 'Every letter sampled onto a grid: LED dots at Thin, crisp pixels at Regular, solid blocks at Black.', 'Status: all systems go.', 'Now boarding gate 12', '#0891B2', '#22D3EE'),
  makeSeed('marquee', 'Marquee', 'display', 'Art Deco', 'High crossbars, perfect circles and a tiny x-height straight from a 1920s theatre sign.', 'Tonight only, at eight.', 'The grand opening gala', '#B45309', '#FCD34D'),
  makeSeed('gravure', 'Gravure', 'display', "Engraver's gothic", 'Wide, calm letters with hairline spurs, like a calling card or a banknote.', 'Est. by appointment only.', 'Private client services', '#166534', '#86EFAC'),
  makeSeed('rewind', 'Rewind', 'display', 'Rounded condensed', 'Narrow, round-ended and chunky at heavy weights, pure eighties energy for music, games and merch.', 'Press play, then rewind.', 'Mixtape volume two', '#DB2777', '#F472B6'),
  makeSeed('spire', 'Spire', 'display', 'Compressed', 'Ultra narrow and tall for posters, sports scores and headlines that must fit.', 'Taller than the skyline.', 'Final score 104 to 98', '#1D4ED8', '#93C5FD'),
  makeSeed('vector', 'Vector', 'display', 'Angular square', 'Squared, condensed and cut at forty-five degrees for tech, gaming and hardware.', 'Calibrated for speed.', 'System online, 120 fps', '#0F766E', '#5EEAD4'),

  // Mono (3)
  makeSeed('signal', 'Signal', 'mono', 'Monospace', 'A clean sans monospace for code, terminals and tables, with slab i, l and r that never blur.', 'const ship = () => fast;', 'npm run build && deploy', '#0284C7', '#5CC8FF'),
  makeSeed('tally', 'Tally', 'mono', 'Slab monospace', 'Typewriter warmth with modern spacing, for code comments, notes, receipts and logs.', 'Every line, accounted for.', 'Invoice 0042, paid in full', '#52525B', '#D4D4D8'),
  makeSeed('fathom', 'Fathom', 'mono', 'Geometric monospace', 'A squared, geometric monospace with a single-storey a and square dots, steady for code, logs and terminals.', 'let depth = measure();', 'git push origin main', '#3F4D66', '#AAB8D4'),
];

const SEED_MAP = new Map<string, FontzzFamilyRecord>(
  FONTZZ_SEED_CATALOG.map((f) => [f.slug, f])
);

export function getSeedFontzzBySlug(slug?: string | null): FontzzFamilyRecord | null {
  if (!slug) return null;
  return SEED_MAP.get(slug.trim().toLowerCase()) ?? null;
}

/**
 * Native Fontzz stack — all 36 families now carry 386 glyphs (100% Vietnamese
 * including ă â đ ê ô ơ ư + all 5 tones) plus wght/ital/opsz variable axes.
 */
export function buildHarmonizedStack(font: FontzzFamilyRecord): string {
  const esc = font.name.replace(/"/g, '\\"');
  return `"${esc}", ${font.fallback}`;
}

export function buildSiteFontOverrideCss(font: FontzzFamilyRecord | null): string {
  if (!font) return '';
  const stack = buildHarmonizedStack(font);
  let vars = 'font-optical-sizing:auto;';
  if (font.group === 'mono') {
    vars += `--font-mono:${stack};--font-display:${stack};--font-brand:${stack};`;
  } else if (font.group === 'display') {
    vars += `--font-display:${stack};--font-brand:${stack};`;
  } else {
    vars += `--font-display:${stack};--font-brand:${stack};--font-body:${stack};`;
  }
  return [
    font.css,
    `:root,:root[data-site-theme]{${vars}}`,
    'em,i{font-style:italic;font-variation-settings:"ital" 1;}',
  ].join('\n');
}

export function buildFontzzAgentPrompt(font: FontzzFamilyRecord): string {
  const tabularNote =
    font.slug === 'diode'
      ? ''
      : ', and its figures are tabular by default, so numbers line up in tables';
  return [
    `Install the ${font.name} typeface from Game9K Fontzz (${FONTZZ_SITE_URL}) in this project and make it the main reading and display font. It is one variable WOFF2 file (386 glyphs, full Vietnamese coverage) with weight (wght 100-900), italic (ital 0-1) and optical size (opsz 8-72) axes${tabularNote}.`,
    '',
    `1. Download into public/fonts/${font.slug}.woff2:`,
    `   curl -fL --create-dirs -o public/fonts/${font.slug}.woff2 "${THEME_SITE_URL}/fonts/${font.slug}.woff2?v=${FONTZZ_ASSET_VERSION}"`,
    '2. Register both normal and italic @font-face rules with optical sizing in your global stylesheet:',
    buildDualFontFaceCss(font.name, `/fonts/${font.slug}.woff2`),
    `   body { font-family: "${font.name}", ${font.fallback}; font-optical-sizing: auto; }`,
    '   em, i { font-style: italic; font-variation-settings: "ital" 1; }',
    '3. Preload in <head>:',
    `   <link rel="preload" href="/fonts/${font.slug}.woff2" as="font" type="font/woff2" crossorigin>`,
    '',
    `Or query the online MCP server directly at ${FONTZZ_MCP_URL} (tool: get_font_family, slug: "${font.slug}"). Licensed under SIL Open Font License 1.1.`,
  ].join('\n');
}

function parseMcpFontPayload(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;
  const result = (
    data as {
      result?: {
        structuredContent?: Record<string, unknown>;
        content?: Array<{ text?: string }>;
      };
    }
  ).result;
  if (!result) return null;
  if (result.structuredContent && typeof result.structuredContent === 'object') {
    return result.structuredContent;
  }
  const firstText = result.content?.[0]?.text;
  if (typeof firstText === 'string') {
    try {
      return JSON.parse(firstText) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeRemoteFont(raw: Record<string, unknown>): FontzzFamilyRecord | null {
  const slug = typeof raw.slug === 'string' ? raw.slug.trim().toLowerCase() : '';
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!slug || !name) return null;
  const seed = SEED_MAP.get(slug);
  const group: FontzzGroup =
    raw.group === 'serif' || raw.group === 'display' || raw.group === 'mono'
      ? raw.group
      : 'sans';
  const fallback =
    typeof raw.fallback === 'string' && raw.fallback
      ? raw.fallback
      : group === 'mono'
        ? 'ui-monospace, monospace'
        : group === 'serif'
          ? 'ui-serif, serif'
          : 'system-ui, sans-serif';
  // Prefer locally rebuilt v3 Vietnamese-complete WOFF2 bundle for all 36 families
  const rawFontUrl = seed
    ? seed.fontUrl
    : typeof raw.fontUrl === 'string' && raw.fontUrl
      ? raw.fontUrl
      : `/fonts/${slug}.woff2`;
  const fontUrl = withFontzzAssetVersion(rawFontUrl);
  const rawDownloadUrl =
    typeof raw.downloadUrl === 'string' && raw.downloadUrl
      ? raw.downloadUrl
      : `${FONTZZ_SITE_URL}/downloads/${encodeURIComponent(name)}.zip`;
  const downloadUrl = withFontzzAssetVersion(rawDownloadUrl);

  // Always emit dual normal + italic @font-face rules so the rebuilt [wght,ital,opsz]
  // WOFF2 activates true italics even if the remote MCP string only included normal.
  const css = buildDualFontFaceCss(name, fontUrl);

  const style = typeof raw.style === 'string' ? raw.style : seed?.style || group;
  const description =
    typeof raw.description === 'string' ? raw.description : seed?.description || '';
  const suggestedHeadline =
    typeof raw.suggestedHeadline === 'string'
      ? raw.suggestedHeadline
      : seed?.suggestedHeadline || name;

  return {
    slug,
    name,
    group,
    style,
    description,
    sample: typeof raw.sample === 'string' ? raw.sample : seed?.sample || name,
    suggestedHeadline,
    accent: typeof raw.accent === 'string' ? raw.accent : seed?.accent || '#16554C',
    accentDark:
      typeof raw.accentDark === 'string' ? raw.accentDark : seed?.accentDark || '#6FC4B6',
    glyphCount:
      typeof raw.glyphCount === 'number' ? raw.glyphCount : FONTZZ_GLYPH_COUNT,
    axes: Array.isArray(raw.axes)
      ? raw.axes.filter((a): a is string => typeof a === 'string')
      : [...FONTZZ_AXES],
    weights: Array.isArray(raw.weights)
      ? raw.weights.filter((w): w is number => typeof w === 'number')
      : [...FONTZZ_WEIGHTS],
    fontUrl,
    downloadUrl,
    fallback,
    css,
    vi:
      seed?.vi ??
      VI_COPY_MAP[slug] ?? {
        style,
        headline: suggestedHeadline,
        description,
      },
  };
}

async function postFontzzRpc(
  endpoint: string,
  payload: Record<string, unknown>,
  timeoutMs = 4500
): Promise<unknown> {
  const candidates = [endpoint];
  if (endpoint.endsWith('/mcp')) {
    candidates.push(endpoint.replace(/\/mcp$/, '/api/mcp'));
  }

  let lastErr: unknown = null;
  for (const url of candidates) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl?.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr ?? new Error('Fontzz MCP unreachable');
}

export async function callFontzzMcpRpc(
  method: string,
  params: Record<string, unknown>,
  mcpEndpoint = FONTZZ_MCP_URL
): Promise<unknown> {
  const endpoint = normalizeFontzzMcpUrl(mcpEndpoint);
  return postFontzzRpc(endpoint, {
    jsonrpc: '2.0',
    id: 1,
    method,
    params,
  });
}

export async function fetchFontzzCatalogViaMcp(
  mcpEndpoint = FONTZZ_MCP_URL
): Promise<{ fonts: FontzzFamilyRecord[]; live: boolean; endpoint: string }> {
  const endpoint = normalizeFontzzMcpUrl(mcpEndpoint);
  try {
    const json = await postFontzzRpc(endpoint, {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'list_font_families',
        arguments: {},
      },
    });
    const parsed = parseMcpFontPayload(json);
    const rawFonts = Array.isArray(parsed?.fonts) ? parsed.fonts : [];
    const normalized = rawFonts
      .map((item) =>
        item && typeof item === 'object'
          ? normalizeRemoteFont(item as Record<string, unknown>)
          : null
      )
      .filter((item): item is FontzzFamilyRecord => Boolean(item));

    if (normalized.length > 0) {
      return { fonts: normalized, live: true, endpoint };
    }
  } catch {
    // Fallback to embedded seed catalog when offline
  }

  return { fonts: FONTZZ_SEED_CATALOG, live: false, endpoint };
}

export async function fetchFontzzFamilyViaMcp(
  slug: string,
  mcpEndpoint = FONTZZ_MCP_URL
): Promise<FontzzFamilyRecord | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const endpoint = normalizeFontzzMcpUrl(mcpEndpoint);
  try {
    const json = await postFontzzRpc(
      endpoint,
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'get_font_family',
          arguments: { slug: cleanSlug },
        },
      },
      4000
    );
    const parsed = parseMcpFontPayload(json);
    if (parsed) {
      const remote = normalizeRemoteFont(parsed);
      if (remote) return remote;
    }
  } catch {
    // Fallback below
  }

  return getSeedFontzzBySlug(cleanSlug);
}
