/* ===== 1.5: six more formats. Their lists are in the packs; this file gives them a length, a place in the running order and a worked example. ===== */
Object.assign(MIN, { golpooch: 3, kalagh: 2.5, whisper: 3.5, hum: 2.5, proverb: 2, songword: 2 });
POOL.first.push('kalagh', 'proverb', 'songword');
POOL.middle.push('golpooch', 'whisper', 'hum', 'kalagh');
POOL.last.push('golpooch', 'songword', 'proverb');
EASY.push('kalagh', 'proverb');
QUICK.push('proverb', 'songword');
Object.assign(GUIDE, {
  golpooch: { ex: 'مثلاً شش مشت جلو آمده. شکارچی می‌گوید «این پوچ» و آن مشت باز می‌شود: خالی بود. دوباره «این هم پوچ»… و آخر سر روی یک مشت می‌زند و می‌گوید «گل!»' },
  kalagh: { stake: 'double', ex: 'مثلاً روی صفحه می‌آید «گنجشک… پر!»: انگشت‌ها بالا. بعد می‌آید «قابلمه… پر!»: هر کس انگشتش را بلند کند، بیرون است.' },
  whisper: { ex: 'مثلاً جمله این است: «سه خرسِ خسته با قطار به اصفهان رفتند.» نفرِ اول درِ گوشِ دومی می‌گوید، دومی درِ گوشِ سومی… و نفرِ آخر بلند می‌گوید: «سه خروسِ بسته در قطار اصفهان دیدند»!' },
  hum: { ex: 'مثلاً آهنگ «تولدت مبارک» است. هم‌قبیله‌ای‌ها فقط «هوم هوم هوم‌هوم هوم هوم» می‌کنند تا حدس بزنی.' },
  proverb: { ex: 'مثلاً روی صفحه می‌آید «از دل برود…» و تو تمامش می‌کنی: «…هر آنکه از دیده برفت.»' },
  songword: { ex: 'مثلاً کلمه «باد» است. یک تکه از هر آهنگی که «باد» تویش باشد بخوان: دو سه کلمه‌اش کافی است، به شرطی که کلمه را بشنویم.' }
});
