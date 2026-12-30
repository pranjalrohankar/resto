import { useState, type ReactNode } from 'react';

type Navigate = (path: string) => void;
const foodPhotos = {
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=85',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=700&q=85',
  pizza: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=700&q=85',
  dining: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85',
};
const formatMoney = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;

function Picture({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <div role="img" aria-label={alt} className={`flex items-center justify-center bg-[#DCE9D7] p-5 text-center text-[#065902] ${className}`}>{alt}</div>
    : <img src={src} alt={alt} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}

function Arrow({ className = '' }: { className?: string }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>;
}
function Mark() {
  return <img src="/dj-cafe-logo.png" alt="DJ Cafe 24/7 logo" className="h-11 w-11 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-[#173B29]/20" />;
}
function Jump({ to, go, children, className = '' }: { to: string; go: Navigate; children: ReactNode; className?: string }) {
  return <a href={to} onClick={e => { e.preventDefault(); go(to); }} className={className}>{children}</a>;
}
const pill = 'inline-flex min-h-12 items-center justify-center gap-3 rounded-full px-6 text-sm font-medium transition hover:-translate-y-0.5 focus-visible:outline-offset-4';

export function LandingPage({ go }: { go: Navigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <div className="min-h-screen bg-[#FFFEF9] text-[#173B29]">
    <div className="flex min-h-9 flex-wrap items-center justify-center gap-x-3 bg-[#DCECBE] px-4 py-2 text-center text-xs font-medium">
      Freshly prepared · Made with love · Played with passion.
      <Jump to="/guest/menu" go={go} className="inline-flex items-center gap-1 underline underline-offset-4">Explore menu <Arrow className="h-3 w-3" /></Jump>
    </div>
    <header className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-5 px-5 py-5 md:px-10">
      <Jump to="/" go={go} className="flex items-center gap-2.5"><Mark /><span className="text-xl font-semibold tracking-[-0.5px]">DJ Cafe <span className="text-[#078C31]">24/7</span></span></Jump>
      <button aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DCE3D7] md:hidden"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 6h18M3 12h18M3 18h18" /></svg></button>
      <nav aria-label="Website navigation" className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-wrap items-center justify-center gap-6 md:flex md:w-auto md:gap-9`}>
        {[['QR System', '/qr'], ['Menu', '/guest/menu?table=1'], ['Kitchen Panel', '/kitchen'], ['Admin Panel', '/admin']].map(([label, to]) => <Jump key={to} to={to} go={go} className="py-3 text-sm font-medium transition hover:text-[#078C31]">{label}</Jump>)}
      </nav>
      <div className="hidden items-center gap-6 md:flex"><Jump to="/login" go={go} className="py-3 text-sm font-medium">Log in</Jump><Jump to="/register" go={go} className={`${pill} bg-[#03462B] text-white`}>Get started <Arrow /></Jump></div>
    </header>
    <main>
      <section className="mx-auto grid max-w-[1320px] items-center gap-10 px-5 pb-14 pt-8 md:px-10 lg:grid-cols-[1.04fr_1fr] lg:gap-8 lg:pb-20 lg:pt-10">
        <div className="py-4 lg:py-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#DCE3D7] bg-white px-3.5 py-2 text-xs font-medium"><span className="h-2 w-2 rounded-full bg-[#078C31]" />Music &amp; Coffee · Great Food · Good Vibes</div>
          <h1 className="max-w-[650px] text-[43px] font-medium leading-[1.12] tracking-[-2px] sm:text-[58px] lg:text-[66px] xl:text-[75px]">DJ Cafe 24/7.<br />Wok &amp; <span className="relative inline-block text-[#078C31]">Beats.<svg className="absolute -bottom-3 left-0 h-4 w-full text-[#F28705]" viewBox="0 0 260 18" fill="none" aria-hidden="true"><path d="M3 13Q130-3 256 9M23 17Q120 6 222 13" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg></span></h1>
          <p className="mb-8 mt-9 max-w-[450px] text-base leading-8 text-[#59695C]">Maggi Specials, Eggs, Fries, Tea &amp; Coffee, plus DJ’s Wok &amp; Beats Indo-Chinese menu — freshly prepared 24/7. Scan your table QR to order right away.</p>
          <div className="flex flex-wrap gap-3"><Jump to="/qr" go={go} className={`${pill} bg-[#03462B] text-white`}>Open QR System <Arrow /></Jump><Jump to="/guest/menu?table=1" go={go} className={`${pill} border border-[#C9D2C5]`}>View Full Menu</Jump></div>
          <div className="mt-8 flex items-center gap-3"><div className="flex -space-x-2">{['AS', 'RP', 'NK', 'PM'].map((n, i) => <span key={n} style={{ background: ['#E9C8AE', '#D8E5B4', '#EDBAA8', '#E3D9B9'][i] }} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FFFEF9] text-[10px] font-semibold text-[#34412F]">{n}</span>)}</div><div><p className="text-xs tracking-[2px] text-[#A35A00]">★★★★★</p><p className="mt-1 text-xs text-[#59695C]">For the people behind great food.</p></div></div>
        </div>
        <div className="relative min-h-[470px] sm:min-h-[555px]">
          <div className="absolute inset-x-2 bottom-4 top-3 overflow-hidden rounded-[170px_170px_40px_40px] bg-[#F4D8B5]">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 550 600" fill="none" aria-hidden="true"><circle cx="285" cy="285" r="224" stroke="#D69B62" strokeWidth="1" /><circle cx="285" cy="285" r="200" stroke="#D69B62" strokeWidth="1" /><path d="M-20 510Q180 360 580 520V630H-20Z" fill="#E3E9C2" /></svg>
          </div>
          <div className="absolute left-[10%] right-[10%] top-[13%] aspect-square overflow-hidden rounded-full border-[10px] border-[#FFFDF3] shadow-[0_22px_50px_#3B3B241F] sm:top-[10%]"><Picture src={foodPhotos.salad} alt="A vibrant bowl of fresh seasonal vegetables and greens" className="h-full w-full" /></div>
          <div className="absolute left-0 top-[10%] flex -rotate-6 items-center gap-3 rounded-2xl bg-white p-4 shadow-lg"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF5E9] text-xl text-[#065902]">✓</span><div><p className="text-sm font-semibold">Order’s up!</p><p className="mt-1 text-xs text-[#59695C]">Good things, on time.</p></div></div>
          <div className="absolute bottom-0 right-0 w-[224px] rotate-3 rounded-2xl bg-[#03462B] p-5 text-white shadow-lg"><div className="flex justify-between text-xs text-[#D1E4CB]"><span>A little growth, daily.</span><Arrow className="h-4 w-4" /></div><div className="mt-3 flex items-baseline gap-2"><strong className="text-3xl font-medium">₹48,650</strong><span className="rounded-full bg-[#C0EE86] px-2 py-1 text-[10px] font-semibold text-[#173B29]">↗ 12.8%</span></div><div className="mt-5 flex h-12 items-end gap-2">{[35, 55, 45, 75, 60, 90, 78, 100, 90].map((h, i) => <div key={i} style={{ height: `${h}%` }} className="flex-1 rounded-t bg-[#BDE98D]" />)}</div><p className="mt-3 text-[10px] text-[#D1E4CB]">ILLUSTRATIVE RESTAURANT DATA</p></div>
          <div className="absolute bottom-12 left-0 flex h-24 w-24 -rotate-12 items-center justify-center rounded-full bg-[#F28705] text-center text-sm font-semibold leading-5 text-[#302311]">Made for<br />your kind<br />of busy. ↗</div>
          <svg className="absolute right-0 top-0 h-16 w-16 text-[#F03733]" viewBox="0 0 70 70" fill="none" aria-hidden="true"><path d="M35 1v68M1 35h68M11 11l48 48M11 59l48-48" stroke="currentColor" strokeWidth="3" /></svg>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] border-y border-[#E0E3D8] px-5 py-7"><p className="text-center text-xs font-medium tracking-[2px] text-[#64715E]">FOR NEIGHBORHOOD FAVORITES & THE NEXT BIG THING</p><div className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-5 text-xl font-semibold tracking-tight text-[#53634C]"><span className="italic">the green fork</span><span className="tracking-[3px]">SPICE ROUTE</span><span>urban plate.</span><span className="font-normal">café bloom</span><span className="tracking-tight">ROOTS & CO.</span></div></section>
      <section className="mx-auto max-w-[1320px] px-5 py-20 md:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5"><div><p className="mb-3 text-xs font-semibold uppercase tracking-[2px] text-[#68765F]">One platform. A happier restaurant.</p><h2 className="text-3xl font-medium leading-tight tracking-[-1.5px] sm:text-[43px]">Everything in sync.<br />Everyone in their element.</h2></div><Jump to="/features" go={go} className={`${pill} border border-[#C9D2C5]`}>Meet your new toolkit <Arrow /></Jump></div>
        <div className="grid gap-5 lg:grid-cols-3">
          {[{ tag: '01 / FRONT OF HOUSE', title: 'A smoother service.\nA warmer welcome.', desc: 'Know your floor at a glance. Keep tables turning and guests feeling right at home.', bg: '#E5EDCF', to: '/floor-management', image: foodPhotos.dining, alt: 'Beautifully plated dishes in a welcoming restaurant' }, { tag: '02 / THE GUEST EXPERIENCE', title: 'From “that looks good”\nto “one more, please.”', desc: 'Beautiful digital menus, effortless QR ordering, and a bill that splits without the maths.', bg: '#F8DDC5', to: '/guest', image: foodPhotos.biryani, alt: 'Fragrant biryani topped with fresh herbs' }, { tag: '03 / BACK OF HOUSE', title: 'Less kitchen chaos.\nMore chef’s kiss.', desc: 'Every ticket in the right hands. Every dish out on time. That’s a kitchen in its happy place.', bg: '#F4DAD6', to: '/kds', image: foodPhotos.pizza, alt: 'Freshly baked pizza with vibrant tomato and basil' }].map(f => <Jump key={f.tag} to={f.to} go={go} className="group overflow-hidden rounded-[24px]" ><article style={{ background: f.bg }} className="flex h-full flex-col"><div className="p-7"><p className="text-xs font-medium tracking-wider">{f.tag}</p><h3 className="my-5 whitespace-pre-line text-2xl font-medium leading-snug tracking-[-.7px]">{f.title}</h3><p className="min-h-20 text-sm leading-7 text-[#4E5D49]">{f.desc}</p><span className="mt-5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#173B29]/30 transition group-hover:bg-white"><Arrow /></span></div><Picture src={f.image} alt={f.alt} className="mx-5 mt-auto h-52 w-[calc(100%-40px)] rounded-t-[18px] transition duration-500 group-hover:scale-[1.03]" /></article></Jump>)}
        </div>
      </section>
      <section className="bg-[#03462B] px-5 py-16 text-[#F7FAEE] md:px-10"><div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-2"><div><p className="text-xs font-medium tracking-[2px] text-[#C4E6AC]">GOOD INSTINCTS. GREAT INSIGHTS.</p><h2 className="my-5 text-4xl font-medium leading-tight tracking-[-1.5px] sm:text-5xl">Your next big idea?<br /><span className="text-[#C4E6AC]">It’s in the numbers.</span></h2><p className="max-w-md text-sm leading-7 text-[#D1E1D0]">See what’s selling, spot your busiest hours, and find little ways to grow. Clear insights, without the spreadsheet headache.</p><Jump to="/analytics" go={go} className={`${pill} mt-7 bg-[#D8EDBA] text-[#173B29]`}>See the bigger picture <Arrow /></Jump></div><div className="rounded-[24px] bg-[#F5F5ED] p-7 text-[#173B29]"><div className="flex justify-between"><h3 className="font-semibold">A good week, served fresh.</h3><span className="text-xs text-[#53634C]">Demo data</span></div><div className="mb-6 mt-5 flex items-center gap-3"><strong className="text-4xl font-medium tracking-tight">₹3,24,850</strong><span className="rounded-full bg-[#D8EDBA] px-2 py-1 text-xs">+12.8% ↗</span></div><div className="flex h-44 items-end justify-between gap-3">{[45, 64, 52, 75, 62, 95, 83].map((n, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-3"><div style={{ height: `${n}%`, background: i === 5 ? '#F28705' : '#078C31' }} className="w-full max-w-10 rounded-t-lg" /><span className="text-xs text-[#53634C]">{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</span></div>)}</div></div></div></section>
      <section className="mx-auto max-w-4xl px-5 py-20 text-center"><span className="text-xl tracking-[5px] text-[#A45B00]">★★★★★</span><blockquote className="my-7 text-2xl font-medium leading-relaxed tracking-[-.7px] sm:text-3xl">“Freshly prepared · Made with love · Played with passion.”</blockquote><p className="text-sm text-[#59695C]">DJ Cafe 24/7 — Music &amp; Coffee · Great Food · Good Vibes</p></section>
      <section className="mx-5 mb-16 overflow-hidden rounded-[28px] bg-[#F3D4B5] px-5 py-14 text-center md:mx-10"><p className="mb-4 text-xs font-semibold tracking-[2px]">READY TO ORDER?</p><h2 className="mx-auto max-w-xl text-4xl font-medium leading-tight tracking-[-1.5px] sm:text-5xl">Open 24/7.<br />Always Fresh.</h2><p className="my-5 text-sm text-[#4D5B43]">Scan your table QR or explore both menu cards online.</p><Jump to="/guest/menu" go={go} className={`${pill} bg-[#03462B] text-white`}>Order now <Arrow /></Jump></section>
    </main>
    <footer className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-7 border-t border-[#E0E3D8] px-5 py-8 md:px-10"><Jump to="/" go={go} className="flex items-center gap-2"><Mark /><span className="text-lg font-semibold tracking-tight">DJ Cafe 24/7</span></Jump><p className="text-xs text-[#59695C]">© {new Date().getFullYear()} DJ Cafe 24/7 · Music &amp; Coffee · Great Food · Good Vibes</p><div className="flex gap-6 text-sm">{[['Menu', '/guest/menu'], ['Scan Table', '/guest/scan'], ['Dashboard', '/dashboard']].map(([label, to]) => <Jump key={to} to={to} go={go} className="py-3">{label}</Jump>)}</div></footer>
  </div>;
}

type DashboardOrder = { id: number; table: number; status: string; paid: number; time: string; discount?:number; items: { food: { price: number; category:string }; qty: number }[] };
export function ReferenceDashboard({ go, orders, occupied, tableCount, paid, download, branch, feedback }: { go: Navigate; orders: DashboardOrder[]; occupied: number; tableCount: number; paid: number; download?: () => void; branch: string; feedback:{rating:number}[] }) {
  const [period, setPeriod] = useState('This week');
  const [categoryPeriod, setCategoryPeriod] = useState('Today');
  const averageRating=feedback.length?(feedback.reduce((sum,entry)=>sum+entry.rating,0)/feedback.length).toFixed(1):null;
  const range = (selection:string) => {const date=new Date();date.setHours(0,0,0,0);if(selection==='This week')date.setDate(date.getDate()-(date.getDay()+6)%7);if(selection==='This month')date.setDate(1);return date.getTime()};
  const revenue = orders.filter(o=>Date.parse(o.time)>=range(period)).reduce((sum,o)=>sum+o.paid,0);
  const counts=[0,0,0];
  for(const order of orders.filter(o=>o.status!=='Cancelled'&&Date.parse(o.time)>=range(categoryPeriod)))for(const line of order.items)counts[line.food.category==='Noodles'||line.food.category==='Rice'?0:line.food.category==='Maggi Specials'||line.food.category==='Tea & Coffee'?1:2]+=line.qty*line.food.price;
  const categoryTotal=counts.reduce((a,b)=>a+b,0);
  const first=categoryTotal?Math.round(counts[0]/categoryTotal*100):0, second=categoryTotal?Math.min(100-first,Math.round(counts[1]/categoryTotal*100)):0;
  const categories = [['Wok & Noodles/Rice', first], ['Maggi & Drinks', second], ['Other categories', categoryTotal?100-first-second:0]] as const;
  const validOrders=orders.filter(o=>o.status!=='Cancelled');
  const average=validOrders.reduce((sum,o)=>sum+Math.round(o.items.reduce((s,i)=>s+i.qty*i.food.price,0)*1.05)-(o.discount||0),0)/Math.max(1,validOrders.length);
  const currentDate=new Date();
  const buckets=Array.from({length:7},(_,index)=>{
    const start=new Date(range(period));
    if(period==='Today')start.setHours(index*3);
    else if(period==='This month')start.setDate(index*5+1);
    else start.setDate(start.getDate()+index);
    const end=new Date(start);
    if(period==='Today')end.setHours(index===6?24:(index+1)*3);else end.setDate(start.getDate()+(period==='This month'?5:1));
    if(period==='This month'&&index===6){end.setMonth(currentDate.getMonth()+1,1)}
    return {label:period==='Today'?`${index*3}:00`:period==='This month'?String(index*5+1):start.toLocaleDateString('en-IN',{weekday:'short'}), value: orders.filter(o=>Date.parse(o.time)>=+start&&Date.parse(o.time)<+end&&(period!=='This month'||new Date(o.time).getMonth()===currentDate.getMonth())).reduce((sum,o)=>sum+o.paid,0)};
  });
  const maxBucket=Math.max(1,...buckets.map(bucket=>bucket.value));
  const statCards = [
    { title: 'Total revenue', value: formatMoney(paid), delta: 'Paid', sub: 'Branch collections', icon: '₹', dark: true },
    { title: 'Total orders', value: String(orders.length), delta: 'All orders', sub: 'Branch orders', icon: '▥', dark: false },
    { title: 'Active tables', value: `${occupied}`, delta: `${Math.round(occupied / Math.max(1, tableCount) * 100)}%`, sub: `Out of ${tableCount} tables`, icon: '⌗', dark: false },
    { title: 'Average order value', value: formatMoney(average), delta: 'Incl. GST', sub: 'Excludes cancelled', icon: '◇', dark: false },
  ];
  const panel = 'min-w-0 rounded-[18px] bg-white p-4 lg:p-5';
  const selectStyle = 'min-h-11 max-w-36 rounded-full bg-transparent px-2 text-sm font-medium outline-offset-2';
  return <div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-[25px] font-semibold leading-tight tracking-[-1px] lg:text-[28px]">{branch} <span className="font-normal text-[#58625A]">(DJ Cafe 24/7)</span></h1><p className="mt-1 text-sm text-[#5E665F]">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>{download&&<button onClick={download} className="flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium">Export report <Arrow className="h-4 w-4 -rotate-45" /></button>}</div>
    <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 content-start gap-4">
        <div className="grid gap-3 sm:grid-cols-2">{statCards.map(s => <article key={s.title} className={`relative min-w-0 overflow-hidden rounded-[18px] p-4 ${s.dark ? 'bg-[#03462B] text-white' : 'bg-white'}`}>
          <svg className={`pointer-events-none absolute right-0 top-0 h-full w-1/2 ${s.dark ? 'text-white/[.035]' : 'text-[#173B29]/[.025]'}`} aria-hidden="true"><defs><pattern id={`dots-${s.title.replaceAll(' ', '')}`} width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="4" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill={`url(#dots-${s.title.replaceAll(' ', '')})`} /></svg>
          <div className="relative flex items-center justify-between"><span className={`flex h-8 w-8 items-center justify-center rounded-full text-lg ${s.dark ? 'bg-white text-[#03462B]' : s.title === 'Active tables' ? 'bg-[#FFF3E4] text-[#945000]' : 'bg-[#EEEEEC] text-[#485448]'}`}>{s.icon}</span><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${s.title === 'Active tables' ? 'bg-[#FFF3E4] text-[#945000]' : 'bg-[#B2F568] text-[#173B29]'}`}>{s.delta}</span></div>
          <p className={`relative mb-1 mt-2 text-sm ${s.dark ? 'text-[#CEE0D4]' : 'text-[#58625A]'}`}>{s.title}</p><div className="relative flex items-baseline gap-2"><strong className="text-[27px] font-semibold leading-tight tracking-[-1px]">{s.value}</strong><span className={`ml-auto max-w-28 text-right text-sm leading-4 ${s.dark ? 'text-[#CEE0D4]' : 'text-[#58625A]'}`}>{s.sub.replace(' vs. yesterday', '')}</span></div>
        </article>)}</div>
        <section className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold tracking-[-.5px]">Branch revenue</h2><p className="mt-1 text-sm text-[#58625A]">Payments by order date.</p></div><select aria-label="Revenue chart period" className={selectStyle} value={period} onChange={e => setPeriod(e.target.value)}>{['Today','This week','This month'].map(s => <option key={s}>{s}</option>)}</select></div><strong className="mt-2 block text-2xl">{formatMoney(revenue)}</strong><div className="mt-3 grid h-36 grid-cols-7 gap-1" role="img" aria-label={buckets.map(bucket=>`${bucket.label}: ${formatMoney(bucket.value)}`).join(', ')}>{buckets.map(bucket=><div key={bucket.label} className="flex min-w-0 flex-col items-center justify-end"><div className="flex h-full w-full items-end justify-center border-b border-[#DCE3D7]"><div className="w-1/2 rounded-t bg-[#078C31]" title={formatMoney(bucket.value)} style={{height:`${bucket.value/maxBucket*100}%`}} /></div><span className="pt-2 text-xs text-[#58625A]">{bucket.label.replace(':00','h')}</span></div>)}</div></section>
      </div>
      <div className="grid min-w-0 content-start gap-4">
        <section className="rounded-[18px] border border-[#C5D4C7] bg-[#D9E5DC] p-4 lg:p-5"><div className="flex items-center justify-between gap-2"><div><h2 className="text-lg font-semibold tracking-[-.5px]">Sales by category</h2><p className="mt-0.5 text-sm text-[#4B5D50]">A taste of what’s popular.</p></div><select aria-label="Category chart period" className={selectStyle} value={categoryPeriod} onChange={e => setCategoryPeriod(e.target.value)}>{['Today', 'This week'].map(s => <option key={s}>{s}</option>)}</select></div>
          <div className="mx-auto my-3 aspect-square w-[min(100%,164px)] rounded-full border border-white/70" role="img" aria-label={categoryTotal?`Category sales: ${categories.map(([n, v]) => `${n} ${v}%`).join(', ')}`:'No category sales in this period'} style={{ background: categoryTotal?`conic-gradient(from 90deg,#03462B 0 ${first}%,#078C31 ${first}% ${first+second}%,#73BB91 0)`:'#E9EFEB' }} />
          <div className="space-y-2">{categories.map(([name, value], i) => <div key={name} className="flex items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full" style={{ background: ['#03462B', '#078C31', '#73BB91'][i] }} /><span className="flex-1">{name}</span><strong className="font-medium">{value}%</strong></div>)}</div>
        </section>
        <section className={panel}><h2 className="text-lg font-semibold tracking-[-.5px]">Guest experience</h2><div className="my-3 flex items-center gap-4">{averageRating&&<strong className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#03462B] text-lg text-white">{averageRating}★</strong>}<p className="text-sm text-[#526156]">{feedback.length?`${feedback.length} reviews for this branch`:'No guest reviews for this branch yet.'}</p></div><Jump to="/customers" go={go} className="flex min-h-11 items-center justify-between border-t border-[#E9ECE6] pt-2 text-sm font-medium">Read guest feedback <Arrow className="h-4 w-4" /></Jump></section>
      </div>
    </div>
    <div className="mb-4 mt-7 flex items-center gap-3"><h2 className="text-sm font-medium text-[#59665C]">More from your restaurant</h2><span className="h-px flex-1 bg-[#DCE2DB]" /><span className="text-sm text-[#59665C]">Scroll to explore ↓</span></div>
    <div className="mb-4 grid gap-4 sm:grid-cols-3">
      {[
        { title: 'Kitchen queue', value: orders.filter(o => ['New', 'Accepted', 'Preparing'].includes(o.status)).length, label: 'Tickets awaiting preparation', color: '#F28705', background: '#FFF3E4', text: '#895000', route: '/kds' },
        { title: 'Ready for service', value: orders.filter(o => o.status === 'Ready').length, label: 'Fresh dishes ready for pickup', color: '#F03733', background: '#FDEDEC', text: '#9C2825', route: '/staff/tables' },
        { title: 'Cancelled orders', value: orders.filter(o => o.status === 'Cancelled').length, label: 'Review and reduce cancellations', color: '#D90404', background: '#FDEDEC', text: '#B10303', route: '/orders' },
      ].map(item => <Jump key={item.title} to={item.route} go={go} className="flex items-center gap-4 rounded-[18px] bg-white p-5 transition hover:shadow-sm"><span style={{ background: item.background, color: item.text }} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-semibold">{item.value}</span><div className="min-w-0 flex-1"><h3 className="flex items-center gap-2 text-sm font-semibold"><span style={{ background: item.color }} className="h-1.5 w-1.5 rounded-full" />{item.title}</h3><p className="mt-1 text-sm text-[#657064]">{item.label}</p></div><Arrow className="h-4 w-4 shrink-0" /></Jump>)}
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"><section className={panel}><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold tracking-[-.5px]">Fresh from the kitchen</h2><Jump to="/orders" go={go} className="inline-flex min-h-11 items-center gap-2 text-sm">All orders <Arrow className="h-4 w-4" /></Jump></div><div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm"><thead><tr className="border-b border-[#E7EAE4] text-[#657064]">{['Order', 'Table', 'Amount', 'Status'].map(t => <th key={t} className="pb-3 pr-4 font-normal">{t}</th>)}</tr></thead><tbody>{orders.slice(-4).reverse().map(o => <tr key={o.id} className="border-b border-[#EFF0EC] last:border-0"><td className="py-4 pr-4 font-medium"><Jump to="/orders" go={go}>#{o.id}</Jump></td><td className="pr-4 text-[#657064]">Table {String(o.table).padStart(2, '0')}</td><td className="pr-4">{formatMoney(o.items.reduce((s, i) => s + i.qty * i.food.price, 0) * 1.05)}</td><td><span className={`rounded-full px-3 py-1 text-xs ${['Ready', 'Served', 'Completed'].includes(o.status) ? 'bg-[#EAF5E9] text-[#065902]' : o.status === 'Cancelled' ? 'bg-[#FDEDEC] text-[#D90404]' : 'bg-[#FFF3E4] text-[#895000]'}`}>{o.status}</span></td></tr>)}</tbody></table></div></section><section className="relative overflow-hidden rounded-[18px] bg-[#F4DBBD] p-5"><p className="text-xs font-medium tracking-wider">THE GUEST SIDE OF DJ CAFE 24/7</p><h2 className="relative z-10 mt-4 max-w-48 text-2xl font-medium leading-tight tracking-tight">A deliciously<br />simple experience.</h2><p className="relative z-10 mb-5 mt-3 max-w-48 text-sm leading-6 text-[#5A5143]">Scan. Discover. Order.<br />Let your menu do the talking.</p><Jump to="/guest" go={go} className="relative z-10 inline-flex min-h-11 items-center gap-3 rounded-full bg-[#03462B] px-5 text-sm text-white">Explore guest app <Arrow className="h-4 w-4" /></Jump><Picture src={foodPhotos.biryani} alt="Freshly prepared biryani" className="absolute -bottom-5 -right-12 h-48 w-48 rounded-full border-[6px] border-[#FAEBD5] opacity-70 sm:opacity-100" /></section></div>
  </div>;
}
